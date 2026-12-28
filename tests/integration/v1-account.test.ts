import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DELETE } from "@/app/api/v1/account/devices/[id]/route";
import { GET, PATCH } from "@/app/api/v1/account/route";
import { USERNAME_CHANGES_PER_WINDOW } from "@/lib/account/constants";
import { assignUsername } from "@/lib/account/username";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { db } from "@/lib/db";
import { resetSchedulerEnvironment, seedUser, useSchedulerEnvironment } from "./helpers";

const T0 = new Date("2026-03-10T12:00:00Z");
beforeEach(() => useSchedulerEnvironment(T0));
afterEach(() => resetSchedulerEnvironment());

type Account = {
  username: string;
  changes: { allowed: boolean; note: string };
  devices: { id: number; name: string; lastUsedAt: string; current: boolean }[];
};

const freeName = () => `name_${crypto.randomUUID().slice(0, 8)}`;

function device(userId: number, name: string) {
  const headers = { authorization: `Bearer ${issueApiToken(db, userId, name)}` };
  const url = "http://localhost/api/v1/account";
  return {
    get: () => GET(new Request(url, { headers })),
    account: async () => (await (await GET(new Request(url, { headers }))).json()) as Account,
    rename: (body: unknown) =>
      PATCH(new Request(url, { method: "PATCH", headers, body: JSON.stringify(body) })),
    signOut: (id: number | string) =>
      DELETE(new Request(`${url}/devices/${id}`, { method: "DELETE", headers }), {
        params: Promise.resolve({ id: String(id) }),
      }),
  };
}

describe("the account in the app", () => {
  it("has the name, the changes left and the devices, saying which one asks", async () => {
    const userId = await seedUser();
    const username = await assignUsername(userId);
    const phone = device(userId, "iPhone");
    device(userId, "iPad");
    device(await seedUser(), "someone else's");

    expect(await phone.account()).toMatchObject({
      username,
      changes: { allowed: true, note: "2 of 2 changes left this month" },
      devices: [
        { name: "iPhone", current: true, lastUsedAt: T0.toISOString() },
        { name: "iPad", current: false },
      ],
    });
  });

  it("renames by the web's rules, until the changes are used up", async () => {
    const phone = device(await seedUser(), "iPhone");
    for (let i = 0; i < USERNAME_CHANGES_PER_WINDOW; i++) {
      const name = freeName();
      const answer = await phone.rename({ username: ` ${name.toUpperCase()} ` });
      expect(answer.status).toBe(200);
      expect(((await answer.json()) as Account).username).toBe(name);
      expect((await phone.account()).username).toBe(name);
    }
    expect((await phone.account()).changes.allowed).toBe(false);
    const refused = await phone.rename({ username: freeName() });
    expect(refused.status).toBe(400);
    expect(await refused.json()).toEqual({ error: "no username changes left for now" });
  });

  it("says why a name can't be used", async () => {
    const taken = await assignUsername(await seedUser());
    const phone = device(await seedUser(), "iPhone");
    const refusal = async (username: string) => {
      const answer = await phone.rename({ username });
      expect(answer.status).toBe(400);
      return ((await answer.json()) as { error: string }).error;
    };
    expect(await refusal(taken)).toBe("that username is taken");
    expect(await refusal("a b!")).toBe("only letters, numbers and _");
    expect((await phone.rename({ username: "x".repeat(65) })).status).toBe(400);
    expect((await phone.rename({})).status).toBe(400);
  });

  it("signs out another device, which then gets nothing", async () => {
    const userId = await seedUser();
    const phone = device(userId, "iPhone");
    const tablet = device(userId, "iPad");
    const id = (await phone.account()).devices.find(({ name }) => name === "iPad")?.id ?? 0;
    expect((await phone.signOut(id)).status).toBe(204);
    expect((await tablet.get()).status).toBe(401);
    expect((await phone.account()).devices.map(({ name }) => name)).toEqual(["iPhone"]);
    expect((await phone.signOut("abc")).status).toBe(400);
  });

  it("leaves someone else's device signed in", async () => {
    const other = device(await seedUser(), "theirs");
    const id = (await other.account()).devices[0]?.id ?? 0;
    await device(await seedUser(), "mine").signOut(id);
    expect((await other.get()).status).toBe(200);
  });

  it("is refused without a valid sign-in", async () => {
    const headers = { authorization: "Bearer nope" };
    const request = (method: string) => new Request("http://localhost/x", { method, headers });
    expect((await GET(request("GET"))).status).toBe(401);
    expect((await PATCH(request("PATCH"))).status).toBe(401);
    const params = Promise.resolve({ id: "1" });
    expect((await DELETE(request("DELETE"), { params })).status).toBe(401);
  });
});
