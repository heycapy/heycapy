import type { SyncedBucket } from "../buckets/list";
import type { SyncedItem } from "../items/list";
import { isClosedStatus } from "../items/status";
import type { WireReminderSettings } from "../sync/wire";
import { addLocalDays } from "../time/zoned";
import type { QuickRemindChoice } from "./constants";
import { inputsFor } from "./plan";
import { askedReminder, nextDeadlineReminder, nextOverdueAlert } from "./schedule";

export const quickRemindAt = (choice: QuickRemindChoice, now: Date, timezone: string): Date =>
  choice === "tomorrow"
    ? addLocalDays(now, 1, timezone)
    : new Date(now.getTime() + Number(choice) * 60_000);

// When a reminder someone moved will go out, null when none is waiting. Quiet hours can make it
// later than the time that was asked for
export function movedReminderAt(
  item: SyncedItem,
  bucket: SyncedBucket,
  settings: WireReminderSettings | undefined,
  deviceZone: string,
  now: Date
): Date | null {
  const asked = askedReminder(item);
  if (isClosedStatus(item.status) || !asked || asked <= now) return null;
  const inputs = inputsFor(item, bucket, settings, deviceZone);
  const [next] = [nextDeadlineReminder(inputs), nextOverdueAlert(inputs)]
    .filter((at) => at !== null)
    .sort((a, b) => a.getTime() - b.getTime());
  return next && asked <= next ? next : null;
}
