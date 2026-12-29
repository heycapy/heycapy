import type { PlannedReminder } from "@heycapy/core/reminders/plan";
import { alarmId } from "./alarms";
import { MAX_SCHEDULED } from "./constants";

// An urgent item whose alarm isn't set gets a notification at that time; one that rings gets no second one
export function notificationsFor(
  reminders: PlannedReminder[],
  alarms: PlannedReminder[],
  ringing: Set<string>
): PlannedReminder[] {
  const all = new Map([...reminders, ...alarms].map((reminder) => [reminder.id, reminder]));
  for (const alarm of alarms) {
    if (ringing.has(alarmId(alarm))) all.delete(alarm.id);
  }
  return [...all.values()].sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX_SCHEDULED);
}
