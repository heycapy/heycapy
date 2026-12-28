import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { listOldBuckets } from "@heycapy/core/buckets/old";
import type { StoredRecord } from "@heycapy/core/sync/types";
import { POST } from "@/app/api/v1/buckets/[id]/restore/route";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { setBucketHidden } from "@/lib/buckets/hide";
import { db } from "@/lib/db";
import { buckets } from "@/lib/db/schema";
import {
  reminderOf,
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedMember,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";
import { fetchPage } from "./sync-device";

const T0 = new Date("2026-03-10T12:00:00Z");
const DEADLINE = new Date("2026-03-20T12:00:00Z");
beforeEach(() => useSchedulerEnvironment(T0));
afterEach(() => resetSchedulerEnvironment());

const restore = (userId: number, bucketId: number | string, token?: string) =>
  POST(
    new Request("http://localhost/x", {
      method: "POST",
      headers: { authorization: `Bearer ${token ?? issueApiToken(db, userId, "iPhone")}` },
    }),
    { params: Promise.resolve({ id: String(bucketId) }) }
  );
const rowOf = (bucketId: number) => db.select().from(buckets).where(eq(buckets.id, bucketId)).get();
const rename = (bucketId: number, name: string) =>
  db.update(buckets).set({ name }).where(eq(buckets.id, bucketId)).run();
const oldOn = (userId: number) =>
  listOldBuckets(fetchPage(userId, 0).records as unknown as StoredRecord[], userId);

describe("bringing a bucket back from the app", () => {
  it.each([
    ["an archived one", { archivedAt: T0 }],
    ["a deleted one", { deletedAt: T0 }],
    ["one that was archived and then deleted", { archivedAt: T0, deletedAt: T0 }],
  ])("works for %s, and its reminders start again", async (_, hidden) => {
    const owner = await seedUser();
    const bucketId = await seedBucket(owner);
    const itemId = await seedItem(owner, bucketId, { deadline: DEADLINE });
    setBucketHidden(owner, bucketId, hidden);
    expect((await reminderOf(itemId, owner))?.nextReminderAt ?? null).toBeNull();
    expect(oldOn(owner).map(({ id }) => id)).toEqual([bucketId]);

    expect((await restore(owner, bucketId)).status).toBe(204);
    expect(rowOf(bucketId)).toMatchObject({ archivedAt: null, deletedAt: null });
    expect((await reminderOf(itemId, owner))?.nextReminderAt).toEqual(DEADLINE);
    expect(oldOn(owner)).toEqual([]);
  });

  it("says so when its name was taken meanwhile", async () => {
    const owner = await seedUser();
    const [bucketId, taken] = [await seedBucket(owner), await seedBucket(owner)];
    rename(bucketId, "garden");
    setBucketHidden(owner, bucketId, { deletedAt: T0 });
    rename(taken, "Garden");

    const refused = await restore(owner, bucketId);
    expect(refused.status).toBe(400);
    expect(((await refused.json()) as { error: string }).error).toMatch(/already exists/);
    expect(rowOf(bucketId)?.deletedAt).toEqual(T0);
  });

  it("is only for the owner, who is the only one to see it", async () => {
    const [owner, member] = [await seedUser(), await seedUser()];
    const bucketId = await seedBucket(owner);
    await seedMember(bucketId, member);
    setBucketHidden(owner, bucketId, { archivedAt: T0 });
    expect(oldOn(member)).toEqual([]);
    for (const userId of [member, await seedUser()]) {
      expect((await restore(userId, bucketId)).status).toBe(400);
    }
    expect((await restore(owner, bucketId, "nope")).status).toBe(401);
    expect((await restore(owner, "abc")).status).toBe(400);
    expect(rowOf(bucketId)?.archivedAt).toEqual(T0);
  });
});
