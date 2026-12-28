import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/v1/buckets/join/route";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { createInvite } from "@/lib/buckets/invites";
import { db } from "@/lib/db";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";
import { fetchPage } from "./sync-device";

beforeEach(() => useSchedulerEnvironment(new Date("2026-03-10T12:00:00Z")));
afterEach(() => resetSchedulerEnvironment());

const join = (userId: number, body: unknown, token = issueApiToken(db, userId, "iPhone")) =>
  POST(
    new Request("http://localhost/x", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    })
  );

async function invited() {
  const [owner, guest] = [await seedUser(), await seedUser()];
  const bucketId = await seedBucket(owner);
  const itemId = await seedItem(owner, bucketId, { deadline: new Date("2026-03-20T12:00:00Z") });
  const invite = await createInvite(owner, bucketId);
  if (!invite.ok) throw new Error(invite.error);
  return { guest, bucketId, itemId, code: invite.code };
}

describe("joining a bucket from the app", () => {
  it("answers with the bucket, which the next sync brings with its items", async () => {
    const { guest, bucketId, itemId, code } = await invited();
    const joined = await join(guest, { code });
    expect(joined.status).toBe(200);
    expect(await joined.json()).toEqual({ bucketId });

    const ids = fetchPage(guest, 0).records.map(({ entity, id }) => `${entity} ${id}`);
    expect(ids).toEqual(expect.arrayContaining([`bucket ${bucketId}`, `item ${itemId}`]));
  });

  it("says when a code is wrong or was used by someone else", async () => {
    const { guest, code } = await invited();
    await join(guest, { code });
    const other = await seedUser();
    for (const tried of [code, "ZZZZ9999"]) {
      const refused = await join(other, { code: tried });
      expect(refused.status).toBe(400);
      expect(((await refused.json()) as { error: string }).error).toMatch(/isn't valid/);
    }
  });

  it("needs a sign-in and a code", async () => {
    const { guest, code } = await invited();
    expect((await join(guest, { code }, "nope")).status).toBe(401);
    for (const body of [{}, { code: 5 }, { code, bucketId: 1 }]) {
      expect((await join(guest, body)).status).toBe(400);
    }
    expect((await join(guest, { code })).status).toBe(200);
  });
});
