import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { POST as archive } from "@/app/api/v1/buckets/[id]/archive/route";
import { DELETE as leave } from "@/app/api/v1/buckets/[id]/members/me/route";
import { DELETE as remove } from "@/app/api/v1/buckets/[id]/route";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { db } from "@/lib/db";
import { bucketMembers, buckets } from "@/lib/db/schema";
import {
  reminderOf,
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedMember,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";

const T0 = new Date("2026-03-10T12:00:00Z");
const DEADLINE = new Date("2026-03-20T12:00:00Z");
beforeEach(() => useSchedulerEnvironment(T0));
afterEach(() => resetSchedulerEnvironment());

type Route = typeof archive;
const callWith = (route: Route, token: string, bucketId: number | string) =>
  route(
    new Request("http://localhost/x", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    }),
    { params: Promise.resolve({ id: String(bucketId) }) }
  );
const callAs = (route: Route, userId: number, bucketId: number | string) =>
  callWith(route, issueApiToken(db, userId, "iPhone"), bucketId);

const rowOf = (bucketId: number) => db.select().from(buckets).where(eq(buckets.id, bucketId)).get();
const isMember = (bucketId: number, userId: number) =>
  db
    .select()
    .from(bucketMembers)
    .where(and(eq(bucketMembers.bucketId, bucketId), eq(bucketMembers.userId, userId)))
    .get() !== undefined;

async function shared() {
  const owner = await seedUser();
  const member = await seedUser();
  const bucketId = await seedBucket(owner);
  await seedMember(bucketId, member);
  return { owner, member, bucketId };
}

describe("taking a bucket away from the app", () => {
  it.each([
    ["archives", archive, "archivedAt", "deletedAt"],
    ["moves to the trash", remove, "deletedAt", "archivedAt"],
  ] as const)("%s it for the owner, and stops its reminders", async (_, route, set, other) => {
    const { owner, bucketId } = await shared();
    const itemId = await seedItem(owner, bucketId, { deadline: DEADLINE });
    expect((await reminderOf(itemId, owner))?.nextReminderAt).toEqual(DEADLINE);

    expect((await callAs(route, owner, bucketId)).status).toBe(204);
    expect(rowOf(bucketId)?.[set]).toEqual(T0);
    expect(rowOf(bucketId)?.[other]).toBeNull();
    expect((await reminderOf(itemId, owner))?.nextReminderAt ?? null).toBeNull();
  });

  it("is only for the owner", async () => {
    const { member, bucketId } = await shared();
    for (const userId of [member, await seedUser()]) {
      expect((await callAs(archive, userId, bucketId)).status).toBe(400);
      expect((await callAs(remove, userId, bucketId)).status).toBe(400);
    }
    expect(rowOf(bucketId)).toMatchObject({ archivedAt: null, deletedAt: null });
  });

  it("lets a member leave, and nobody else with them", async () => {
    const { owner, member, bucketId } = await shared();
    const other = await seedUser();
    await seedMember(bucketId, other);
    expect((await callAs(leave, member, bucketId)).status).toBe(204);
    expect([owner, member, other].map((id) => isMember(bucketId, id))).toEqual([true, false, true]);
    expect((await callAs(leave, member, bucketId)).status).toBe(400);
  });

  it("tells the owner why they can't leave", async () => {
    const { owner, bucketId } = await shared();
    const refused = await callAs(leave, owner, bucketId);
    expect(refused.status).toBe(400);
    expect(((await refused.json()) as { error: string }).error).toMatch(/owner can't/);
    expect(isMember(bucketId, owner)).toBe(true);
  });

  it("needs a valid sign-in and a bucket", async () => {
    const { owner, bucketId } = await shared();
    for (const route of [archive, remove, leave]) {
      expect((await callWith(route, "nope", bucketId)).status).toBe(401);
      expect((await callAs(route, owner, "abc")).status).toBe(400);
    }
    expect(rowOf(bucketId)).toMatchObject({ archivedAt: null, deletedAt: null });
  });
});
