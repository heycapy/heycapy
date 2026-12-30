import type { items } from "@/lib/db/schema";
import { isClosedStatus } from "@heycapy/core/items/status";
import { askedReminder } from "@heycapy/core/reminders/schedule";

type Item = Pick<typeof items.$inferSelect, "status" | "remindNotBefore" | "notifiedAt"> & {
  nextReminderAt?: Date | null;
  nextOverdueAt?: Date | null;
};

export function pendingRemindAgainAt(item: Item, now: Date): Date | null {
  const asked = askedReminder(item);
  if (isClosedStatus(item.status) || !asked || asked <= now) return null;
  const pings = [item.nextReminderAt, item.nextOverdueAt]
    .filter((d): d is Date => d instanceof Date)
    .sort((a, b) => a.getTime() - b.getTime());
  return pings[0] ?? asked;
}
