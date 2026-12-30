import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DELETE } from "@/app/api/v1/account/devices/[id]/route";
import { POST as DELETION } from "@/app/api/v1/account/deletion/route";
import { GET as EXPORT } from "@/app/api/v1/account/export/route";
import { GET, PATCH } from "@/app/api/v1/account/route";
import { GET as TIMEZONES } from "@/app/api/v1/timezones/route";
import { USERNAME_CHANGES_PER_WINDOW } from "@/lib/account/constants";
import { buildAccountExport } from "@/lib/account/export";
import { assignUsername } from "@/lib/account/username";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { db } from "@/lib/db";
import { bucketMembers, itemReminders, items, users, userSettings } from "@/lib/db/schema";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";

const T0 = new Date("2026-03-10T12:00:00Z");
beforeEach(() => useSchedulerEnvironment(T0));
afterEach(() => resetSchedulerEnvironment());

type Account = {
  username: string;
  avatar: string | null;
  timezone: { id: string; city: string } | null;
  sharedBuckets: { id: number; name: string }[];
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
    timezones: (here: string) =>
      TIMEZONES(new Request(`http://localhost/api/v1/timezones?here=${here}`, { headers })),
    deletion: (body: unknown) =>
      DELETION(
        new Request(`${url}/deletion`, { method: "POST", headers, body: JSON.stringify(body) })
      ),
    export: () => EXPORT(new Request(`${url}/export`, { headers })),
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

  it("gives the same data as the web's download, only to the person it is about", async () => {
    const userId = await seedUser();
    await seedItem(userId, await seedBucket(userId), {
      title: "water plants",
      deadline: T0,
    });
    const answer = await device(userId, "iPhone").export();
    expect(answer.headers.get("cache-control")).toBe("no-store");
    const text = await answer.text();
    expect(text).toContain("water plants");
    expect(JSON.parse(text)).toEqual(JSON.parse(JSON.stringify(await buildAccountExport(userId))));
    expect(await (await device(await seedUser(), "iPad").export()).text()).not.toContain(
      "water plants"
    );
    expect(
      (
        await EXPORT(
          new Request("http://localhost/api/v1/account/export", {
            headers: { authorization: "Bearer wrong" },
          })
        )
      ).status
    ).toBe(401);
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

describe("the picture in the app", () => {
  it("is kept, and goes away when nothing is drawn", async () => {
    const phone = device(await seedUser(), "iPhone");
    expect((await phone.account()).avatar).toBeNull();
    const drawing = "a".repeat(255) + ".";
    expect(await (await phone.rename({ avatar: drawing })).json()).toEqual({ avatar: drawing });
    expect((await phone.account()).avatar).toBe(drawing);
    expect(await (await phone.rename({ avatar: ".".repeat(256) })).json()).toEqual({
      avatar: null,
    });
    expect((await phone.account()).avatar).toBeNull();
  });

  it("has to be a picture, and one change at a time", async () => {
    const phone = device(await seedUser(), "iPhone");
    for (const body of [
      { avatar: "a" },
      { avatar: "z".repeat(256) },
      { avatar: null, timezone: "UTC" },
    ]) {
      expect((await phone.rename(body)).status).toBe(400);
    }
  });
});

describe("the timezone in the app", () => {
  it("is saved, unless there is no such place", async () => {
    const userId = await seedUser();
    const phone = device(userId, "iPhone");
    await db.update(userSettings).set({ timezone: "UTC" }).where(eq(userSettings.userId, userId));
    expect((await phone.account()).timezone).toBeNull();

    const saved = await phone.rename({ timezone: "Asia/Calcutta" });
    expect(await saved.json()).toEqual({ timezone: { id: "Asia/Kolkata", city: "Kolkata" } });
    expect((await phone.account()).timezone?.city).toBe("Kolkata");
    expect((await phone.rename({ timezone: "Mars/Base" })).status).toBe(400);
    expect((await phone.account()).timezone?.city).toBe("Kolkata");
  });

  it("is picked from a list, which knows where the phone is by an old name too", async () => {
    const phone = device(await seedUser(), "iPhone");
    const { timezones, here } = (await (await phone.timezones("Asia/Calcutta")).json()) as {
      timezones: { id: string; city: string; country: string; also: string[] }[];
      here: string | null;
    };
    expect(here).toBe("Asia/Kolkata");
    const of = (id: string) => timezones.find((zone) => zone.id === id);
    expect(of("Asia/Kolkata")).toMatchObject({ city: "Kolkata", country: "India" });
    expect(of("America/New_York")?.city).toBe("New York");
    expect(of("Europe/Brussels")?.also).toEqual(
      expect.arrayContaining(["Netherlands", "Amsterdam"])
    );
    expect(new Set(timezones.map(({ id }) => id)).size).toBe(timezones.length);
    expect(((await (await phone.timezones("nowhere")).json()) as { here: null }).here).toBeNull();
  });
});

describe("deleting the account in the app", () => {
  const exists = (userId: number) =>
    db.select({ id: users.id }).from(users).where(eq(users.id, userId)).get() !== undefined;

  it("takes a code, and then everything is gone and the phone is signed out", async () => {
    const userId = await seedUser();
    const itemId = await seedItem(userId, await seedBucket(userId), { deadline: T0 });
    const phone = device(userId, "iPhone");
    const { devCode } = (await (await phone.deletion({})).json()) as { devCode: string };

    const wrong = await phone.deletion({ code: devCode === "000000" ? "111111" : "000000" });
    expect(await wrong.json()).toEqual({ error: "Wrong or expired code." });
    expect(exists(userId)).toBe(true);

    expect((await phone.deletion({ code: devCode })).status).toBe(204);
    expect(exists(userId)).toBe(false);
    expect(db.select().from(items).where(eq(items.id, itemId)).all()).toEqual([]);
    expect(db.select().from(itemReminders).where(eq(itemReminders.itemId, itemId)).all()).toEqual(
      []
    );
    expect((await phone.get()).status).toBe(401);
  });

  it("waits until nobody else is in their buckets", async () => {
    const userId = await seedUser();
    const phone = device(userId, "iPhone");
    const bucketId = await seedBucket(userId);
    await db.insert(bucketMembers).values({ bucketId, userId: await seedUser() });

    expect((await phone.account()).sharedBuckets).toMatchObject([{ id: bucketId }]);
    expect((await phone.deletion({})).status).toBe(400);
    expect(exists(userId)).toBe(true);
  });
});
