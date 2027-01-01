import type { ItemId } from "@/types/ids";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { buckets } from "@/lib/db/schema";
import { updateBucketSchemaAction, updateBucketSettingsAction } from "@/app/(app)/bucket-actions";
import { getMemberChannels } from "@/lib/notifications/channels";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedMember,
  seedUser,
  useSchedulerEnvironment,
  reminderOf,
} from "./helpers";

const session = vi.hoisted(() => ({ userId: 0, email: "" }));
vi.mock("@/lib/auth/session", () => ({ getSession: async () => session }));

beforeEach(() => useSchedulerEnvironment(new Date("2026-03-10T12:00:00Z")));
afterEach(() => resetSchedulerEnvironment());

const QUIET = { from: "18:00", to: "09:00" };

async function seedWorkBucket() {
  const userId = await seedUser();
  session.userId = userId;
  const bucketId = await seedBucket(userId, {
    medium: ["telegram"],
    repeat: "once",
    notifyAt: "08:00",
    quietHours: QUIET,
  });
  return { userId, bucketId };
}

function saveFromDialog(bucketId: number, notifyAt?: string) {
  return updateBucketSettingsAction(
    bucketId,
    `Work ${Math.random()}`,
    { sortBy: "deadline", drag: false, readonly: false, showCompleted: true },
    { notifyAt, repeat: "daily" },
    { notifyOnArrival: false, notifyWhenOverdue: false }
  );
}

async function storedRules(bucketId: number): Promise<Record<string, unknown>> {
  const bucket = await db.query.buckets.findFirst({ where: eq(buckets.id, bucketId) });
  return JSON.parse(bucket?.notificationsRules ?? "{}") as Record<string, unknown>;
}

describe("saving bucket settings", () => {
  it("keeps quiet hours, which the dialog does not show", async () => {
    const { bucketId } = await seedWorkBucket();
    expect(await saveFromDialog(bucketId, "08:00")).toEqual({ ok: true });

    const rules = await storedRules(bucketId);
    expect(rules.quietHours).toEqual(QUIET);
    expect(rules.repeat).toBe("daily");
  });

  it("keeps the usual repeat of a birthdays bucket, which the dialog does not show", async () => {
    const { bucketId } = await seedWorkBucket();
    const itemsRules = JSON.stringify({ sortBy: "manual", defaultRepeat: "yearly" });
    await db.update(buckets).set({ itemsRules }).where(eq(buckets.id, bucketId));
    expect(await saveFromDialog(bucketId)).toEqual({ ok: true });

    const bucket = await db.query.buckets.findFirst({ where: eq(buckets.id, bucketId) });
    expect(JSON.parse(bucket?.itemsRules ?? "{}")).toMatchObject({
      sortBy: "deadline",
      defaultRepeat: "yearly",
    });
  });

  it("keeps reminders out of quiet hours after a save", async () => {
    const { userId, bucketId } = await seedWorkBucket();
    // Inside the 18:00–09:00 quiet hours
    const itemId = await seedItem(userId, bucketId, { deadline: new Date("2026-03-10T20:00:00Z") });
    await saveFromDialog(bucketId, "08:00");

    expect((await reminderOf(itemId)).nextReminderAt?.toISOString()).toBe(
      "2026-03-11T09:00:00.000Z"
    );
  });

  it("still clears a field the dialog manages", async () => {
    const { bucketId } = await seedWorkBucket();
    await saveFromDialog(bucketId, undefined);
    expect(await storedRules(bucketId)).not.toHaveProperty("notifyAt");
  });
});

describe("first overdue alert delay", () => {
  function saveOverdue(bucketId: number, overdueFirstAlertMins?: number, on = true) {
    return updateBucketSettingsAction(
      bucketId,
      `Bills ${Math.random()}`,
      { sortBy: "deadline", drag: false, readonly: false, showCompleted: true },
      { repeat: "once" },
      { notifyOnArrival: false, notifyWhenOverdue: on, overdueFirstAlertMins }
    );
  }

  it("moves the next overdue alert as soon as it is saved", async () => {
    const { userId, bucketId } = await seedWorkBucket();
    const deadline = new Date("2026-03-10T15:00:00Z");
    const itemId = await seedItem(userId, bucketId, { deadline });

    await saveOverdue(bucketId, 30);
    expect((await reminderOf(itemId)).nextOverdueAt?.toISOString()).toBe(
      "2026-03-10T15:30:00.000Z"
    );

    await saveOverdue(bucketId, undefined);
    expect((await reminderOf(itemId)).nextOverdueAt?.toISOString()).toBe(
      "2026-03-10T16:00:00.000Z"
    );
  });

  it("is cleared when overdue alerts are turned off", async () => {
    const { bucketId } = await seedWorkBucket();
    await saveOverdue(bucketId, 30, false);
    const bucket = await db.query.buckets.findFirst({ where: eq(buckets.id, bucketId) });
    expect(JSON.parse(String(bucket?.fieldSchema))).not.toHaveProperty("overdueFirstAlertMins");
  });

  it("survives saving the bucket's schema", async () => {
    const { bucketId } = await seedWorkBucket();
    await saveOverdue(bucketId, 240);
    await updateBucketSchemaAction(bucketId, { fields: [] });
    const bucket = await db.query.buckets.findFirst({ where: eq(buckets.id, bucketId) });
    expect(JSON.parse(String(bucket?.fieldSchema))).toMatchObject({ overdueFirstAlertMins: 240 });
  });
});

describe("default reminders", () => {
  const deadline = new Date("2026-03-13T15:00:00Z");

  function saveReminders(bucketId: number, defaultReminders: number[]) {
    return updateBucketSettingsAction(
      bucketId,
      `Bills ${Math.random()}`,
      { sortBy: "deadline", drag: false, readonly: false, showCompleted: true },
      { repeat: "once", defaultReminders },
      { notifyOnArrival: false, notifyWhenOverdue: false }
    );
  }

  async function nextReminder(itemId: ItemId) {
    return (await reminderOf(itemId)).nextReminderAt;
  }

  it("re-schedule items that follow the bucket, and leave the rest alone", async () => {
    const userId = await seedUser();
    session.userId = userId;
    const bucketId = await seedBucket(userId, { medium: ["telegram"] });
    const following = await seedItem(userId, bucketId, { deadline });
    const own = await seedItem(userId, bucketId, { deadline, reminderOffsets: [60] });
    expect(await nextReminder(following)).toEqual(deadline);

    expect(await saveReminders(bucketId, [0, 2 * 24 * 60, 0])).toEqual({ ok: true });

    expect((await storedRules(bucketId)).defaultReminders).toEqual([2 * 24 * 60, 0]);
    expect(await nextReminder(following)).toEqual(new Date("2026-03-11T15:00:00Z"));
    expect(await nextReminder(own)).toEqual(new Date("2026-03-13T14:00:00Z"));
  });

  it("are refused when invalid, keeping the saved ones", async () => {
    const userId = await seedUser();
    session.userId = userId;
    const bucketId = await seedBucket(userId, { medium: ["telegram"], defaultReminders: [60] });

    expect(await saveReminders(bucketId, [-5])).toEqual({
      ok: false,
      error: "Invalid early reminders",
    });
    expect(await saveReminders(bucketId, [0, 5, 10, 15, 30])).toMatchObject({ ok: false });
    expect((await storedRules(bucketId)).defaultReminders).toEqual([60]);
  });
});

describe("checks shared with the assistant", () => {
  it("refuse a value the settings don't have, keeping the saved ones", async () => {
    const { bucketId } = await seedWorkBucket();
    const before = await db.query.buckets.findFirst({ where: eq(buckets.id, bucketId) });

    const result = await updateBucketSettingsAction(
      bucketId,
      "Work",
      { sortBy: "random" as never },
      { notifyAt: "25:00" }
    );

    expect(result).toEqual({ ok: false, error: "Invalid sort by" });
    const after = await db.query.buckets.findFirst({ where: eq(buckets.id, bucketId) });
    expect(after?.itemsRules).toBe(before?.itemsRules);
  });
});

describe("a member of the bucket", () => {
  it("can't save its settings, though they see them", async () => {
    const { bucketId } = await seedWorkBucket();
    const before = await db.query.buckets.findFirst({ where: eq(buckets.id, bucketId) });
    const member = await seedUser();
    await seedMember(bucketId, member);
    session.userId = member;

    expect(
      await updateBucketSettingsAction(
        bucketId,
        "Mine",
        { readonly: true },
        { repeat: "daily" },
        undefined,
        { medium: ["email"], webhooks: [] }
      )
    ).toEqual({ ok: false, error: "Bucket not found" });

    const after = await db.query.buckets.findFirst({ where: eq(buckets.id, bucketId) });
    expect(after).toEqual(before);
    expect((await getMemberChannels(member, bucketId)).medium).toEqual(["telegram"]);
  });
});
