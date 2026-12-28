import { afterEach, describe, expect, it, vi } from "vitest";
import { accountApi, usedText } from "@/settings/account";

afterEach(() => vi.unstubAllGlobals());

const NOW = new Date(2026, 2, 10, 9, 0);
const device = { id: 7, name: "iPad", lastUsedAt: "2026-03-09T12:00:00.000Z", current: false };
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
    const fetched = answering(200, { username: "calm_capy", changes, devices: [device] });
    expect(await api.load()).toEqual({
      ok: true,
      value: {
        username: "calm_capy",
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
