import type { ItemId } from "@/types/ids";

import { and, desc, eq, inArray } from "drizzle-orm";
import {
  nextDeadlineReminder,
  nextOverdueAlert,
  remindAgainAt,
} from "@heycapy/core/reminders/schedule";
import { memberBucketIds } from "@/lib/buckets/access";
import type { DbHandle } from "@/lib/db/handle";
import { itemActions, itemReminders, items } from "@/lib/db/schema";
import { refreshItemReminders, selectReminderRows, toReminderInputs } from "./refresh";

export type ActionSource = (typeof itemActions.$inferInsert)["source"];

// Their own schedule when they are reminded about the item, else someone's who is
function actorRow(h: DbHandle, userId: number, itemId: ItemId) {
  return selectReminderRows(
    h,
    and(eq(items.id, itemId), inArray(items.bucketId, memberBucketIds(userId)))
  )
    .orderBy(desc(eq(itemReminders.userId, userId)))
    .limit(1)
    .get();
}

// Reminds everyone the item reminds. Returns when the person's next ping will actually go out, or
// null when there is nobody to remind
export function remindItemAt(
  h: DbHandle,
  userId: number,
  itemId: ItemId,
  asked: Date,
  source: ActionSource,
  now = new Date()
): Date | null {
  // A device that was offline can ask for a time that is over: late, but not lost. A second on, as
  // times are stored in seconds and one that isn't after the last reminder counts as gone out
  const at = new Date(Math.max(asked.getTime(), now.getTime() + 1000));
  return h.transaction((tx) => {
    const row = actorRow(tx, userId, itemId);
    if (!row) return null;
    tx.update(items)
      .set({ ...remindAgainAt(row.reminder.notifiedAt, at, now), updatedAt: now })
      .where(eq(items.id, itemId))
      .run();
    refreshItemReminders(tx, [itemId]);

    // Quiet hours or "remind at" can push the ping later than asked
    const refreshed = tx
      .select({ reminder: itemReminders.nextReminderAt, overdue: itemReminders.nextOverdueAt })
      .from(itemReminders)
      .where(and(eq(itemReminders.itemId, itemId), eq(itemReminders.userId, userId)))
      .get();
    const next =
      [refreshed?.reminder, refreshed?.overdue]
        .filter((d): d is Date => d instanceof Date)
        .sort((a, b) => a.getTime() - b.getTime())[0] ?? at;
    tx.insert(itemActions)
      .values({ userId, itemId, action: "remindAgain", source, remindAt: next, createdAt: now })
      .run();
    return next;
  });
}

export function cancelRemindAgain(
  h: DbHandle,
  userId: number,
  itemId: ItemId,
  source: ActionSource,
  now = new Date()
): boolean {
  return h.transaction((tx) => {
    const row = actorRow(tx, userId, itemId);
    const remindNotBefore = row?.item.remindNotBefore;
    if (!row || !remindNotBefore || remindNotBefore <= now) return false;
    const without = { ...toReminderInputs(row), remindNotBefore: null };
    const dueNow = (d: Date | null) => d !== null && d.getTime() <= now.getTime();
    tx.update(items)
      .set({
        remindNotBefore: null,
        ...(dueNow(nextDeadlineReminder(without)) && { notifiedAt: now }),
        ...(dueNow(nextOverdueAlert(without)) && { overdueNotifiedAt: now }),
        updatedAt: now,
      })
      .where(eq(items.id, itemId))
      .run();
    tx.insert(itemActions)
      .values({ userId, itemId, action: "cancelRemindAgain", source, createdAt: now })
      .run();
    refreshItemReminders(tx, [itemId]);
    return true;
  });
}
