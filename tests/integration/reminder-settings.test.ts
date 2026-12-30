import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { PATCH } from "@/app/api/v1/settings/reminders/route";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { parseNotificationDefaults } from "@/lib/buckets/follow";
import { db } from "@/lib/db";
import { bucketMembers, buckets, userSettings } from "@/lib/db/schema";
import { SYNC_RATE_LIMIT_MAX } from "@/lib/sync/constants";
import {
  memberChannels,
  parseNotificationRules,
  parseOverdueRules,
} from "@heycapy/core/rules/parse";
import {
  HOUR,
  reminderOf,
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";
import { fetchPage } from "./sync-device";

const T0 = new Date("2026-03-10T12:00:00Z");
const DEADLINE = new Date("2026-03-20T12:00:00Z");
beforeEach(() => useSchedulerEnvironment(T0));
afterEach(() => resetSchedulerEnvironment());

async function phone() {
  const userId = await seedUser();
  const token = issueApiToken(db, userId, "iPhone");
  const patch = (body: unknown, authorization = `Bearer ${token}`) =>
    PATCH(
      new Request("http://localhost/api/v1/settings/reminders", {
        method: "PATCH",
        headers: { authorization },
        body: typeof body === "string" ? body : JSON.stringify(body),
      })
    );
  return { userId, patch, settings: () => fetchPage(userId, 0).reminderSettings };
}

const followTweaks = (bucketId: number, follows: string[]) =>
  db
    .update(buckets)
    .set({ notificationsRules: JSON.stringify({ defaultReminders: [0], followsTweaks: follows }) })
    .where(eq(buckets.id, bucketId))
    .run();
const rulesOf = (bucketId: number) =>
  parseNotificationRules(
    db.select().from(buckets).where(eq(buckets.id, bucketId)).get()?.notificationsRules ?? "{}"
  );

describe("changing reminder settings from the app", () => {
  it("turns quiet hours on and off, and moves a reminder that falls in them", async () => {
    const { userId, patch, settings } = await phone();
    const bucketId = await seedBucket(userId);
    const itemId = await seedItem(userId, bucketId, { deadline: DEADLINE });
    const quietHours = { from: "11:00", to: "14:00" };

    expect((await patch({ quietHours })).status).toBe(204);
    expect(settings()?.quietHours).toEqual(quietHours);
    expect((await reminderOf(itemId))?.nextReminderAt).toEqual(
      new Date(DEADLINE.getTime() + 2 * HOUR)
    );

    expect((await patch({ quietHours: null })).status).toBe(204);
    expect(settings()?.quietHours).toBeNull();
    expect((await reminderOf(itemId))?.nextReminderAt).toEqual(DEADLINE);
  });

  it("changes the buckets that follow the defaults and leaves the others", async () => {
    const { userId, patch, settings } = await phone();
    const follows = await seedBucket(userId);
    const own = await seedBucket(userId);
    followTweaks(follows, ["defaultReminders"]);
    followTweaks(own, []);
    const itemId = await seedItem(userId, follows, { deadline: DEADLINE });

    expect((await patch({ defaultReminders: [15, 60, 15] })).status).toBe(204);
    expect(settings()?.defaultReminders).toEqual([60, 15]);
    expect(rulesOf(follows).defaultReminders).toEqual([60, 15]);
    expect(rulesOf(own).defaultReminders).toEqual([0]);
    expect((await reminderOf(itemId))?.nextReminderAt).toEqual(new Date(DEADLINE.getTime() - HOUR));
  });

  it("moves all-day items to the time picked for them, and leaves items with a time", async () => {
    const { userId, patch, settings } = await phone();
    const follows = await seedBucket(userId);
    const own = await seedBucket(userId);
    followTweaks(follows, ["notifyAt"]);
    followTweaks(own, []);
    const midnight = new Date("2026-03-20T00:00:00Z");
    const allDay = await seedItem(userId, follows, { deadline: midnight });
    const timed = await seedItem(userId, follows, { deadline: DEADLINE });
    const elsewhere = await seedItem(userId, own, { deadline: midnight });
    expect(settings()?.notifyAt).toBe("");

    expect((await patch({ notifyAt: "18:00" })).status).toBe(204);
    expect(settings()?.notifyAt).toBe("18:00");
    const nextOf = async (id: string) => (await reminderOf(id))?.nextReminderAt;
    expect(await nextOf(allDay)).toEqual(new Date("2026-03-20T18:00:00Z"));
    expect(await nextOf(timed)).toEqual(DEADLINE);
    expect(await nextOf(elsewhere)).toEqual(new Date("2026-03-20T09:00:00Z"));
  });

  it("keeps everything that was not sent", async () => {
    const { userId, patch, settings } = await phone();
    const saved = { notifyAt: "08:00", repeat: "daily", medium: ["email"] };
    db.update(userSettings)
      .set({ notificationDefaults: JSON.stringify(saved) })
      .where(eq(userSettings.userId, userId))
      .run();
    await patch({ quietHours: { from: "22:00", to: "07:00" } });
    await patch({ defaultReminders: [] });

    expect(settings()).toMatchObject({
      quietHours: { from: "22:00", to: "07:00" },
      defaultReminders: [],
    });
    const row = db.select().from(userSettings).where(eq(userSettings.userId, userId)).get();
    expect(parseNotificationDefaults(row?.notificationDefaults)).toMatchObject(saved);
  });

  it("changes repeat and overdue where a bucket follows them, and keeps the overdue times", async () => {
    const { userId, patch, settings } = await phone();
    const follows = await seedBucket(userId);
    const own = await seedBucket(userId);
    followTweaks(follows, ["repeat", "overdue"]);
    followTweaks(own, []);
    db.update(userSettings)
      .set({ notificationDefaults: JSON.stringify({ overdueRepeatHours: 5 }) })
      .where(eq(userSettings.userId, userId))
      .run();

    expect((await patch({ repeat: "daily", notifyWhenOverdue: true })).status).toBe(204);
    expect(settings()).toMatchObject({ repeat: "daily", notifyWhenOverdue: true });
    expect(rulesOf(follows).repeat).toBe("daily");
    expect(rulesOf(own).repeat).toBe("once");
    const overdue = (id: number) =>
      db.select().from(buckets).where(eq(buckets.id, id)).get()?.fieldSchema;
    expect(parseOverdueRules(overdue(follows))).toMatchObject({
      notifyWhenOverdue: true,
      overdueRepeatHours: 5,
    });
    expect(parseOverdueRules(overdue(own)).notifyWhenOverdue).toBe(false);
  });

  it("changes the channels, where they follow tweaks", async () => {
    const { userId, patch, settings } = await phone();
    const bucketId = await seedBucket(userId);
    const channels = () =>
      memberChannels(
        db.select().from(bucketMembers).where(eq(bucketMembers.bucketId, bucketId)).get()?.channels
      ).medium;
    db.update(bucketMembers)
      .set({ channels: JSON.stringify({ medium: [], webhooks: [], followsTweaks: true }) })
      .where(eq(bucketMembers.bucketId, bucketId))
      .run();

    expect((await patch({ medium: ["ntfy", "email", "ntfy"] })).status).toBe(204);
    expect(settings()?.medium).toEqual(["ntfy", "email"]);
    expect(channels()).toEqual(["ntfy", "email"]);

    await patch({ repeat: "daily" });
    expect(settings()?.medium).toEqual(["ntfy", "email"]);
    expect((await patch({ medium: null })).status).toBe(204);
    expect(settings()?.medium).toBeNull();
    expect(channels()).toEqual(settings()?.workingChannels);
  });

  it("only changes the person's own", async () => {
    const me = await phone();
    const other = await phone();
    await me.patch({ quietHours: { from: "22:00", to: "07:00" }, defaultReminders: [60] });
    expect(other.settings()).toMatchObject({ quietHours: null, defaultReminders: [0] });
  });

  it.each([
    ["the same start and end", { quietHours: { from: "7:00", to: "07:00" } }],
    ["a time that doesn't exist", { quietHours: { from: "25:00", to: "07:00" } }],
    ["an all-day time that doesn't exist", { notifyAt: "25:00" }],
    ["no all-day time", { notifyAt: "" }],
    ["one end only", { quietHours: { from: "22:00" } }],
    ["too many reminders", { defaultReminders: [1, 2, 3, 4, 5] }],
    ["a reminder after the deadline", { defaultReminders: [-5] }],
    ["a channel that doesn't exist", { medium: ["pigeon"] }],
    ["another way to repeat", { repeat: "hourly" }],
    ["a setting it doesn't know", { theme: "dark" }],
    ["something that isn't JSON", "{"],
  ])("refuses %s and changes nothing", async (_, body) => {
    const { patch, settings } = await phone();
    const before = settings();
    expect((await patch(body)).status).toBe(400);
    expect(settings()).toEqual(before);
  });

  it("refuses a token that isn't valid, and an app stuck in a loop", async () => {
    const { patch } = await phone();
    expect((await patch({}, "Bearer nope")).status).toBe(401);
    for (let i = 0; i < SYNC_RATE_LIMIT_MAX; i++) await patch({ theme: "loop" });
    expect((await patch({})).status).toBe(429);
  });
});
