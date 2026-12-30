import { afterEach, describe, expect, it, vi } from "vitest";
import { accountApi, foundTimezones, placeLine, usedText } from "@/settings/account";

afterEach(() => vi.unstubAllGlobals());

const NOW = new Date(2026, 2, 10, 9, 0);
const device = { id: 7, name: "iPad", lastUsedAt: "2026-03-09T12:00:00.000Z", current: false };
const kept = { avatar: null, timezone: { id: "Asia/Kolkata", city: "Kolkata" }, sharedBuckets: [] };
const changes = { allowed: true, note: "2 of 2 changes left this month" };

function answering(status: number, body?: unknown) {
  const fetched = vi.fn(async (_url: string, _init: RequestInit) =>
    status === 204 ? new Response(null, { status }) : Response.json(body, { status })
  );
  vi.stubGlobal("fetch", fetched);
  return fetched;
}
const api = accountApi("https://capy.test", "secret");

describe("the account page", () => {
  it("loads the account with the phone's token", async () => {
    const fetched = answering(200, {
      username: "calm_capy",
      ...kept,
      changes,
      devices: [device],
    });
    expect(await api.load()).toEqual({
      ok: true,
      value: {
        username: "calm_capy",
        ...kept,
        changes,
        devices: [{ ...device, lastUsedAt: new Date(device.lastUsedAt) }],
      },
    });
    expect(fetched.mock.calls[0]).toMatchObject([
      "https://capy.test/api/v1/account",
      { method: "GET", headers: { authorization: "Bearer secret" } },
    ]);
  });

  it("renames, and passes on why the server refused", async () => {
    const fetched = answering(200, { username: "new_name", changes });
    expect(await api.rename("new_name")).toEqual({
      ok: true,
      value: { username: "new_name", changes },
    });
    expect(fetched.mock.calls[0]?.[1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ username: "new_name" }),
    });
    answering(400, { error: "that username is taken" });
    expect(await api.rename("new_name")).toEqual({ ok: false, error: "that username is taken" });
  });

  it("gets everything there is about the account, to save as a file", async () => {
    const data = { exportedAt: "2026-03-10", buckets: [{ name: "home" }] };
    const fetched = answering(200, data);
    expect(await api.download()).toEqual({ ok: true, value: data });
    expect(fetched.mock.calls[0]).toMatchObject([
      "https://capy.test/api/v1/account/export",
      { method: "GET", headers: { authorization: "Bearer secret" } },
    ]);
  });

  it("saves the picture and the timezone", async () => {
    let fetched = answering(200, { avatar: null });
    expect(await api.draw(null)).toEqual({ ok: true, value: { avatar: null } });
    expect(fetched.mock.calls[0]?.[1]).toMatchObject({ method: "PATCH", body: '{"avatar":null}' });
    fetched = answering(200, { timezone: { id: "Asia/Tokyo", city: "Tokyo" } });
    expect((await api.moveTo("Asia/Tokyo")).ok).toBe(true);
    expect(fetched.mock.calls[0]?.[1]).toMatchObject({ body: '{"timezone":"Asia/Tokyo"}' });
  });

  it("asks for a code before it deletes the account", async () => {
    let fetched = answering(200, {});
    expect(await api.sendDeletionCode()).toEqual({ ok: true, value: {} });
    expect(fetched.mock.calls[0]).toMatchObject([
      "https://capy.test/api/v1/account/deletion",
      { method: "POST", body: "{}" },
    ]);
    fetched = answering(204);
    expect((await api.deleteForever("123456")).ok).toBe(true);
    expect(fetched.mock.calls[0]?.[1]).toMatchObject({ body: '{"code":"123456"}' });
    answering(400, { error: "Wrong or expired code." });
    expect(await api.deleteForever("1")).toEqual({ ok: false, error: "Wrong or expired code." });
  });

  it("signs out the device it was asked to", async () => {
    const fetched = answering(204);
    expect((await api.signOut(7)).ok).toBe(true);
    expect(fetched.mock.calls[0]).toMatchObject([
      "https://capy.test/api/v1/account/devices/7",
      { method: "DELETE" },
    ]);
  });

  it("says when a device was last used, by the day", () => {
    const used = (lastUsedAt: Date, current = false) =>
      usedText({ id: 1, name: "iPad", lastUsedAt, current }, NOW);
    expect(used(new Date(2026, 0, 1), true)).toBe("this phone");
    expect(used(new Date(2026, 2, 10, 0, 5))).toBe("used today");
    expect(used(new Date(2026, 2, 9, 23, 55))).toBe("used yesterday");
    expect(used(new Date(2026, 1, 28))).toBe("used 10 days ago");
  });
});

describe("finding a timezone", () => {
  const zone = (id: string, city: string, country: string, also: string[] = []) => ({
    id,
    city,
    country,
    also,
  });
  const zones = [
    zone("b", "Brussels", "Belgium", ["Netherlands", "Amsterdam"]),
    zone("k", "Kolkata", "India"),
    zone("i", "Indianapolis", "United States of America"),
    zone("l", "London", "United Kingdom"),
  ];
  const found = (query: string, first: (string | undefined)[] = []) =>
    foundTimezones(zones, query, first).map(({ id }) => id);

  it("starts with where the phone is and what is in use", () => {
    expect(found("", ["l", "k"])).toEqual(["l", "k", "b", "i"]);
    expect(found(" ", [undefined])).toEqual(["b", "k", "i", "l"]);
  });

  it("goes by city, country and other cities on the same clock", () => {
    expect(found("amst")).toEqual(["b"]);
    expect(found("INDIA")).toEqual(["i", "k"]);
    expect(found("mars")).toEqual([]);
    expect(placeLine(zones[0], "amst")).toBe("also Amsterdam");
    expect(placeLine(zones[0], "bru")).toBe("Belgium");
    expect(placeLine(zones[0], "")).toBe("Belgium");
  });
});
