import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type * as SessionModule from "@/lib/auth/session";
import { db } from "@/lib/db";
import { apiTokens, users } from "@/lib/db/schema";
import { deleteAccount } from "@/lib/account/delete";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { API_TOKEN_USED_EVERY_MS, OTP_SEND_MAX, OTP_VERIFY_MAX } from "@/lib/auth/constants";
import { createOtp } from "@/lib/auth/otp";
import { getSignedInDevicesAction, signOutDeviceAction } from "@/app/(app)/device-actions";
import { logoutEverywhereAction } from "@/app/(app)/user-settings-actions";
import { POST as sendCode } from "@/app/api/v1/auth/otp/route";
import { DELETE as signOut, POST as signIn } from "@/app/api/v1/auth/token/route";
import { GET as pullRoute } from "@/app/api/v1/sync/pull/route";
import { POST as pushRoute } from "@/app/api/v1/sync/push/route";
import { SYNC_PROTOCOL_HEADER, SYNC_PROTOCOL_VERSION } from "@heycapy/core/sync/constants";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";

const cookie = vi.hoisted(() => ({ session: null as { userId: number; email: string } | null }));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof SessionModule>()),
  getSession: async () => cookie.session,
  deleteSession: async () => {},
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const T0 = new Date("2026-03-10T12:00:00Z");
beforeEach(() => {
  useSchedulerEnvironment(T0);
  cookie.session = null;
});
afterEach(() => resetSchedulerEnvironment());

const post = (path: string, body: unknown) =>
  new Request(`http://localhost/api/v1/${path}`, { method: "POST", body: JSON.stringify(body) });
const authed = (path: string, authorization: string | null, init?: RequestInit) =>
  new Request(`http://localhost/api/v1/${path}`, {
    ...init,
    headers: {
      [SYNC_PROTOCOL_HEADER]: String(SYNC_PROTOCOL_VERSION),
      ...(authorization !== null && { authorization }),
    },
  });
const pullWith = (authorization: string | null) =>
  pullRoute(authed("sync/pull?cursor=0", authorization));
const removeWith = (authorization: string | null) =>
  signOut(authed("auth/token", authorization, { method: "DELETE" }));

const emailOf = (userId: number) =>
  db.select().from(users).where(eq(users.id, userId)).get()?.email ?? "";
const tokensOf = (userId: number) =>
  db.select().from(apiTokens).where(eq(apiTokens.userId, userId)).all();

async function signedIn(userId: number, deviceName = "iPhone") {
  const email = emailOf(userId);
  const response = await signIn(
    post("auth/token", { email, code: await createOtp(email), deviceName })
  );
  expect(response.status).toBe(201);
  return ((await response.json()) as { token: string }).token;
}

describe("signing in on a device", () => {
  it("turns an emailed code into a token that pulls and pushes as that person", async () => {
    const me = await seedUser();
    const other = await seedUser();
    const bucketId = await seedBucket(me);
    const mine = await seedItem(me, bucketId, { deadline: T0 });
    await seedItem(other, await seedBucket(other), { deadline: T0 });

    const sent = await sendCode(post("auth/otp", { email: emailOf(me) }));
    const { devCode } = (await sent.json()) as { devCode: string };
    const response = await signIn(
      post("auth/token", { email: emailOf(me), code: devCode, deviceName: " Arvind's iPhone " })
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
    const { token, user } = (await response.json()) as { token: string; user: { id: number } };
    expect(user.id).toBe(me);
    expect(tokensOf(me).map((t) => t.deviceName)).toEqual(["Arvind's iPhone"]);

    const pulled = await pullWith(`Bearer ${token}`);
    expect(pulled.status).toBe(200);
    const { records } = (await pulled.json()) as { records: { entity: string; id: unknown }[] };
    expect(records.filter((r) => r.entity === "item").map((r) => r.id)).toEqual([mine]);

    const id = "0193f5a0-0000-7000-8000-000000000001";
    const mutation = { seq: 1, type: "item.create", id, bucketId, title: "milk", deadline: null };
    const pushed = await pushRoute(
      authed("sync/push", `Bearer ${token}`, {
        method: "POST",
        body: JSON.stringify({ deviceId: crypto.randomUUID(), mutations: [mutation] }),
      })
    );
    expect(await pushed.json()).toEqual({ results: [{ seq: 1, result: "applied" }] });
  });

  it("makes the account for an email it has not seen", async () => {
    const email = "phone-first@heycapy.test";
    const response = await signIn(
      post("auth/token", { email, code: await createOtp(email), deviceName: "iPhone" })
    );
    expect(response.status).toBe(201);
    expect(db.select().from(users).where(eq(users.email, email)).get()?.username).toBeTruthy();
  });

  it("keeps only a hash of the token", async () => {
    const me = await seedUser();
    const token = await signedIn(me);
    expect(JSON.stringify(tokensOf(me))).not.toContain(token);
  });

  it("refuses a wrong code and a code used twice", async () => {
    const me = await seedUser();
    const email = emailOf(me);
    const code = await createOtp(email);
    const attempt = (given: string) =>
      signIn(post("auth/token", { email, code: given, deviceName: "iPhone" }));
    expect((await attempt("000000")).status).toBe(401);
    expect((await attempt(code)).status).toBe(201);
    expect((await attempt(code)).status).toBe(401);
    expect(tokensOf(me)).toHaveLength(1);
  });

  it("does not use the code up when the rest of the request is invalid", async () => {
    const me = await seedUser();
    const email = emailOf(me);
    const code = await createOtp(email);
    expect((await signIn(post("auth/token", { email, code, deviceName: "  " }))).status).toBe(400);
    expect((await signIn(post("auth/token", { email, code, deviceName: "ok" }))).status).toBe(201);
  });

  it("answers 400 to a body that is not JSON", async () => {
    const broken = (path: string) =>
      new Request(`http://localhost/api/v1/${path}`, { method: "POST", body: "{" });
    expect((await sendCode(broken("auth/otp"))).status).toBe(400);
    expect((await signIn(broken("auth/token"))).status).toBe(400);
  });

  it("limits codes sent and wrong codes, and says when to try again", async () => {
    const email = emailOf(await seedUser());
    const send = () => sendCode(post("auth/otp", { email }));
    for (let i = 0; i < OTP_SEND_MAX; i++) expect((await send()).status).toBe(200);
    const limited = await send();
    expect([limited.status, limited.headers.get("retry-after")]).toEqual([429, "300"]);

    const guess = () => signIn(post("auth/token", { email, code: "0", deviceName: "x" }));
    for (let i = 0; i < OTP_VERIFY_MAX; i++) expect((await guess()).status).toBe(401);
    const locked = await guess();
    expect([locked.status, locked.headers.get("retry-after")]).toEqual([429, "900"]);
  });
});

describe("who a request is", () => {
  it("is nobody without a token or a cookie", async () => {
    expect((await pullWith(null)).status).toBe(401);
    expect((await pullWith("Bearer nope")).status).toBe(401);
    expect((await pullWith("Basic abc")).status).toBe(401);
  });

  it("is the cookie's person when there is no token", async () => {
    const me = await seedUser();
    cookie.session = { userId: me, email: emailOf(me) };
    expect((await pullWith(null)).status).toBe(200);
  });

  it("does not fall back to the cookie when the token is bad", async () => {
    const me = await seedUser();
    cookie.session = { userId: me, email: emailOf(me) };
    expect((await pullWith("Bearer nope")).status).toBe(401);
    expect((await pullWith("Basic abc")).status).toBe(401);
  });

  it("writes the last use at most once an hour", async () => {
    const me = await seedUser();
    const token = issueApiToken(db, me, "iPhone");
    vi.setSystemTime(T0.getTime() + API_TOKEN_USED_EVERY_MS - 1000);
    await pullWith(`Bearer ${token}`);
    expect(tokensOf(me)[0].lastUsedAt).toEqual(T0);
    const later = new Date(T0.getTime() + API_TOKEN_USED_EVERY_MS);
    vi.setSystemTime(later);
    await pullWith(`Bearer ${token}`);
    expect(tokensOf(me)[0].lastUsedAt).toEqual(later);
  });
});

describe("signing out", () => {
  it("ends this device and no other", async () => {
    const me = await seedUser();
    const phone = await signedIn(me, "iPhone");
    const tablet = await signedIn(me, "iPad");
    expect((await removeWith(`Bearer ${phone}`)).status).toBe(204);
    expect((await pullWith(`Bearer ${phone}`)).status).toBe(401);
    expect((await pullWith(`Bearer ${tablet}`)).status).toBe(200);
    expect((await removeWith(`Bearer ${phone}`)).status).toBe(401);
  });

  it("needs the token itself, a cookie is not enough", async () => {
    const me = await seedUser();
    cookie.session = { userId: me, email: emailOf(me) };
    expect((await removeWith(null)).status).toBe(401);
  });

  it("everywhere ends every device of that person only", async () => {
    const me = await seedUser();
    const other = await seedUser();
    const mine = [await signedIn(me, "iPhone"), await signedIn(me, "iPad")];
    const theirs = await signedIn(other);
    cookie.session = { userId: me, email: emailOf(me) };
    await logoutEverywhereAction();
    for (const token of mine) expect((await pullWith(`Bearer ${token}`)).status).toBe(401);
    expect((await pullWith(`Bearer ${theirs}`)).status).toBe(200);
    expect(db.select().from(users).where(eq(users.id, me)).get()?.sessionVersion).toBe(2);
  });

  it("happens by itself when the account is deleted", async () => {
    const me = await seedUser();
    const token = await signedIn(me);
    deleteAccount(me, emailOf(me));
    expect((await pullWith(`Bearer ${token}`)).status).toBe(401);
  });
});

describe("the signed-in devices list", () => {
  it("shows only that person's devices and never the token", async () => {
    const me = await seedUser();
    const token = await signedIn(me, "iPhone");
    await signedIn(await seedUser(), "someone else's");
    cookie.session = { userId: me, email: emailOf(me) };
    const result = await getSignedInDevicesAction();
    expect(result).toEqual({
      ok: true,
      devices: [{ id: tokensOf(me)[0].id, name: "iPhone", lastUsedAt: T0, addedAt: T0 }],
    });
    expect(JSON.stringify(result)).not.toContain(token);
  });

  it("signs out the picked device and no other", async () => {
    const me = await seedUser();
    const phone = await signedIn(me, "iPhone");
    const tablet = await signedIn(me, "iPad");
    cookie.session = { userId: me, email: emailOf(me) };
    expect(await signOutDeviceAction(tokensOf(me)[0].id)).toEqual({ ok: true });
    expect((await pullWith(`Bearer ${phone}`)).status).toBe(401);
    expect((await pullWith(`Bearer ${tablet}`)).status).toBe(200);
  });

  it("can't sign out someone else's device", async () => {
    const me = await seedUser();
    const other = await seedUser();
    const theirs = await signedIn(other);
    cookie.session = { userId: me, email: emailOf(me) };
    await signOutDeviceAction(tokensOf(other)[0].id);
    expect((await pullWith(`Bearer ${theirs}`)).status).toBe(200);
  });

  it("needs a session", async () => {
    const me = await seedUser();
    const token = await signedIn(me);
    expect((await getSignedInDevicesAction()).ok).toBe(false);
    expect((await signOutDeviceAction(tokensOf(me)[0].id)).ok).toBe(false);
    expect((await pullWith(`Bearer ${token}`)).status).toBe(200);
  });
});
