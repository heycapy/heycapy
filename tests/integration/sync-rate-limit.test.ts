import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { SYNC_RATE_LIMIT_MAX, SYNC_RATE_LIMIT_WINDOW_MS } from "@/lib/sync/constants";
import { GET as pullRoute } from "@/app/api/v1/sync/pull/route";
import { POST as pushRoute } from "@/app/api/v1/sync/push/route";
import { SYNC_PROTOCOL_HEADER, SYNC_PROTOCOL_VERSION } from "@heycapy/core/sync/constants";
import { resetSchedulerEnvironment, seedUser, useSchedulerEnvironment } from "./helpers";

const T0 = new Date("2026-03-10T12:00:00Z");
beforeEach(() => useSchedulerEnvironment(T0));
afterEach(() => resetSchedulerEnvironment());

async function device(userId: number) {
  const headers = {
    authorization: `Bearer ${issueApiToken(db, userId, "iPhone")}`,
    [SYNC_PROTOCOL_HEADER]: String(SYNC_PROTOCOL_VERSION),
  };
  const url = "http://localhost/api/v1/sync";
  const body = JSON.stringify({ deviceId: crypto.randomUUID(), mutations: [] });
  return {
    pull: () => pullRoute(new Request(`${url}/pull?cursor=0`, { headers })),
    push: () => pushRoute(new Request(`${url}/push`, { method: "POST", headers, body })),
  };
}

async function useUp(call: () => Promise<Response>) {
  for (let i = 0; i < SYNC_RATE_LIMIT_MAX; i++) expect((await call()).status).not.toBe(429);
}

describe("the sync rate limit", () => {
  it.each(["pull", "push"] as const)(
    "stops a looping %s, says when to come back, then lets it through",
    async (call) => {
      const phone = await device(await seedUser());
      await useUp(phone[call]);
      vi.setSystemTime(T0.getTime() + 20_500);
      const refused = await phone[call]();
      expect(refused.status).toBe(429);
      expect(refused.headers.get("retry-after")).toBe("40");
      vi.setSystemTime(T0.getTime() + SYNC_RATE_LIMIT_WINDOW_MS);
      expect((await phone[call]()).status).not.toBe(429);
    }
  );

  it("still takes changes from someone whose pull is looping", async () => {
    const phone = await device(await seedUser());
    await useUp(phone.pull);
    expect((await phone.pull()).status).toBe(429);
    expect((await phone.push()).status).not.toBe(429);
  });

  it("counts all of one person's devices together and nobody else's", async () => {
    const me = await seedUser();
    await useUp((await device(me)).pull);
    expect((await (await device(me)).pull()).status).toBe(429);
    expect((await (await device(await seedUser())).pull()).status).toBe(200);
  });
});
