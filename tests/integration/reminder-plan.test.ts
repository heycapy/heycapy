import { afterEach, beforeEach, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { applyPage } from "@heycapy/core/sync/apply";
import { planReminders } from "@heycapy/core/reminders/plan";
import { db } from "@/lib/db";
import { itemReminders, userSettings } from "@/lib/db/schema";
import { refreshUserReminders } from "@/lib/reminders/refresh";
import { fetchPage } from "./sync-device";
import {
  HOUR,
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";

const NOW = new Date("2026-03-10T12:00:00Z");
beforeEach(() => useSchedulerEnvironment(NOW));
afterEach(() => resetSchedulerEnvironment());

it("a phone plans the times the server would send at", async () => {
  const me = await seedUser();
  const bucketId = await seedBucket(
    me,
    { medium: ["telegram"], defaultReminders: [90, 0], repeat: "daily" },
    { fields: [], notifyWhenOverdue: true, overdueRepeatHours: 5 }
  );
  db.update(userSettings)
    .set({ timezone: "America/New_York", quietHoursFrom: "20:00", quietHoursTo: "07:30" })
    .where(eq(userSettings.userId, me))
    .run();
  for (const hours of [2, 14, 30, 200]) {
    await seedItem(me, bucketId, { deadline: new Date(NOW.getTime() + hours * HOUR) });
  }
  refreshUserReminders(db, me);

  const page = fetchPage(me, 0);
  const plan = planReminders({
    records: applyPage([], page, me).puts,
    queue: [],
    userId: me,
    settings: page.reminderSettings,
    deviceZone: "Asia/Kolkata",
    now: NOW,
    limit: 500,
  });
  const first = (kind: string, itemId: string) =>
    plan.find((r) => r.id.startsWith(`${kind}:${itemId}:`))?.at;

  const rows = db.select().from(itemReminders).where(eq(itemReminders.userId, me)).all();
  expect(rows).toHaveLength(4);
  for (const row of rows) {
    expect(row.nextReminderAt).not.toBeNull();
    expect(row.nextOverdueAt).not.toBeNull();
    expect(first("reminder", row.itemId)).toEqual(row.nextReminderAt);
    expect(first("overdue", row.itemId)).toEqual(row.nextOverdueAt);
  }
});
