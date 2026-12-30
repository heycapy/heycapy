import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { PATCH } from "@/app/api/v1/buckets/[id]/route";
import { parseBucketSettings } from "@/components/buckets/parseBucketSettings";
import { parseFields } from "@heycapy/core/rules/parse";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { db } from "@/lib/db";
import { buckets } from "@/lib/db/schema";
import { patchReminderSettings } from "@/lib/notifications/reminder-settings";
import {
  HOUR,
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

function patchAs(userId: number, bucketId: number | string, body: unknown) {
  const authorization = `Bearer ${issueApiToken(db, userId, "iPhone")}`;
  return PATCH(
    new Request(`http://localhost/api/v1/buckets/${bucketId}`, {
      method: "PATCH",
      headers: { authorization },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: String(bucketId) }) }
  );
}

function rowOf(bucketId: number) {
  const row = db.select().from(buckets).where(eq(buckets.id, bucketId)).get();
  if (!row) throw new Error("no bucket");
  return row;
}
const settingsOf = (bucketId: number) => parseBucketSettings(rowOf(bucketId));

const FULL = {
  items: {
    sortBy: "manual",
    drag: true,
    readonly: false,
    showCompleted: false,
    defaultDeadlineOffsetDays: 3,
    recurrenceMode: "moveOn",
  },
  notifications: {
    notifyAt: "08:00",
    quietHours: { from: "18:00", to: "19:00" },
    defaultReminders: [60],
    repeat: "daily",
    reminderButtons: ["15"],
    followsTweaks: ["defaultReminders"],
  },
  schema: {
    fields: [{ key: "price", label: "price", type: "number" }],
    notifyOnArrival: true,
    notifyWhenOverdue: true,
    overdueFirstAlertMins: 15,
    overdueRepeatHours: 2,
  },
};

async function fullBucket() {
  const userId = await seedUser();
  const bucketId = await seedBucket(userId);
  db.update(buckets)
    .set({
      itemsRules: JSON.stringify(FULL.items),
      notificationsRules: JSON.stringify(FULL.notifications),
      fieldSchema: JSON.stringify(FULL.schema) as never,
    })
    .where(eq(buckets.id, bucketId))
    .run();
  await patchReminderSettings(userId, { defaultReminders: [60] });
  return { userId, bucketId };
}

describe("changing a bucket's settings from the app", () => {
  it.each([
    [{ name: "groceries" }, { name: "groceries" }],
    [{ sortBy: "deadline" }, { sortBy: "deadline" }],
    [{ showCompleted: true }, { showCompleted: true }],
    [{ recurrenceMode: "wait" }, { recurrenceMode: "wait" }],
    [{ defaultReminders: [15, 0] }, { defaultReminders: [15, 0], followsTweaks: [] }],
    [{ notifyAt: "18:30" }, { notifyAt: "18:30" }],
    [{ notifyAt: "tweaks" }, { followsTweaks: ["defaultReminders", "notifyAt"], notifyAt: "" }],
    [{ repeat: "once" }, { repeat: "once" }],
    [
      { overdue: false },
      {
        notifyWhenOverdue: false,
        overdueRepeatHours: undefined,
        overdueFirstAlertMins: undefined,
      },
    ],
  ])("changes only what was sent: %j", async (patch, changed) => {
    const { userId, bucketId } = await fullBucket();
    const before = settingsOf(bucketId);
    const stored = JSON.parse(rowOf(bucketId).notificationsRules) as { quietHours: unknown };
    expect((await patchAs(userId, bucketId, patch)).status).toBe(204);
    expect(settingsOf(bucketId)).toEqual({ ...before, ...changed });
    const after = JSON.parse(rowOf(bucketId).notificationsRules) as { quietHours: unknown };
    expect(after.quietHours).toEqual(stored.quietHours);
    expect(JSON.stringify(rowOf(bucketId).fieldSchema)).toContain("price");
  });

  it("saves the fields in their order, and nothing else kept beside them changes", async () => {
    const { userId, bucketId } = await fullBucket();
    const before = settingsOf(bucketId);
    const fields = [
      { key: "plan", label: "plan", type: "select", options: ["basic", "pro"] },
      { key: "price", label: "monthly cost", type: "number", validation: { required: true } },
    ];
    expect((await patchAs(userId, bucketId, { fields })).status).toBe(204);
    expect(parseFields(rowOf(bucketId).fieldSchema)).toEqual(fields);
    expect(settingsOf(bucketId)).toEqual(before);
  });

  it("saves fields and settings sent together", async () => {
    const { userId, bucketId } = await fullBucket();
    const patch = { fields: [], overdue: false, name: "groceries" };
    expect((await patchAs(userId, bucketId, patch)).status).toBe(204);
    expect(parseFields(rowOf(bucketId).fieldSchema)).toEqual([]);
    expect(settingsOf(bucketId)).toMatchObject({ name: "groceries", notifyWhenOverdue: false });
  });

  it("refuses fields that can't work, along with whatever came with them", async () => {
    const { userId, bucketId } = await fullBucket();
    const before = rowOf(bucketId);
    const fields = [{ key: "plan", label: "plan", type: "select", options: [] }];
    const refused = await patchAs(userId, bucketId, { name: "groceries", fields });
    expect(refused.status).toBe(400);
    expect(await refused.json()).toEqual({
      error: '"plan" is a choice field and needs options',
    });
    expect(rowOf(bucketId)).toEqual(before);
  });

  it("follows tweaks when asked to, and stops once the bucket has its own", async () => {
    const userId = await seedUser();
    const bucketId = await seedBucket(userId);
    const itemId = await seedItem(userId, bucketId, { deadline: DEADLINE });
    await patchReminderSettings(userId, { defaultReminders: [60] });

    const all = { defaultReminders: "tweaks", repeat: "tweaks", overdue: "tweaks" };
    expect((await patchAs(userId, bucketId, all)).status).toBe(204);
    expect(settingsOf(bucketId)).toMatchObject({
      defaultReminders: [60],
      followsTweaks: ["defaultReminders", "repeat", "overdue"],
    });
    const before = (hours: number) => new Date(DEADLINE.getTime() - hours * HOUR);
    expect((await reminderOf(itemId))?.nextReminderAt).toEqual(before(1));

    await patchAs(userId, bucketId, { defaultReminders: [120] });
    expect((await reminderOf(itemId))?.nextReminderAt).toEqual(before(2));
    expect(settingsOf(bucketId).followsTweaks).toEqual(["repeat", "overdue"]);
    await patchReminderSettings(userId, { defaultReminders: [15] });
    expect(settingsOf(bucketId).defaultReminders).toEqual([120]);
  });

  it("alerts about overdue items once turned on, in a bucket without fields too", async () => {
    const userId = await seedUser();
    const bucketId = await seedBucket(userId);
    const itemId = await seedItem(userId, bucketId, { deadline: DEADLINE });
    expect((await reminderOf(itemId))?.nextOverdueAt).toBeNull();
    await patchAs(userId, bucketId, { overdue: true });
    expect((await reminderOf(itemId))?.nextOverdueAt).not.toBeNull();
  });

  it("is only for the owner", async () => {
    const owner = await seedUser();
    const bucketId = await seedBucket(owner);
    const member = await seedUser();
    await seedMember(bucketId, member);
    const before = rowOf(bucketId);
    for (const userId of [member, await seedUser()]) {
      expect((await patchAs(userId, bucketId, { name: "mine now" })).status).toBe(400);
      expect((await patchAs(userId, bucketId, { fields: [] })).status).toBe(400);
    }
    expect(rowOf(bucketId)).toEqual(before);
  });

  it("says why a name can't be used", async () => {
    const userId = await seedUser();
    const bucketId = await seedBucket(userId);
    const other = rowOf(await seedBucket(userId)).name;
    const refusal = async (name: string) =>
      ((await (await patchAs(userId, bucketId, { name })).json()) as { error: string }).error;
    expect(await refusal("  ")).toBe("Name is required");
    expect(await refusal(other)).toMatch(/already/i);
  });

  it.each([
    { sortBy: "colour" },
    { defaultReminders: [1, 2, 3, 4, 5] },
    { repeat: "hourly" },
    { notifyAt: "6 pm" },
    { webhookKey: "x" },
    null,
  ])("refuses %j", async (patch) => {
    const userId = await seedUser();
    const bucketId = await seedBucket(userId);
    const before = rowOf(bucketId);
    expect((await patchAs(userId, bucketId, patch)).status).toBe(400);
    expect(rowOf(bucketId)).toEqual(before);
  });

  it("leaves a bucket in the trash alone, and needs a valid sign-in", async () => {
    const userId = await seedUser();
    const bucketId = await seedBucket(userId);
    db.update(buckets).set({ deletedAt: T0 }).where(eq(buckets.id, bucketId)).run();
    expect((await patchAs(userId, bucketId, { sortBy: "manual" })).status).toBe(400);
    expect((await patchAs(userId, "abc", {})).status).toBe(400);
    const anonymous = new Request("http://localhost/x", {
      method: "PATCH",
      headers: { authorization: "Bearer nope" },
      body: "{}",
    });
    const params = Promise.resolve({ id: String(bucketId) });
    expect((await PATCH(anonymous, { params })).status).toBe(401);
  });
});
