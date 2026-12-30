import type { SyncedBucket } from "@heycapy/core/buckets/list";
import {
  withoutUrgentTime,
  withUrgentTime as settled,
  type UrgentContext,
} from "@heycapy/core/items/urgent-time";
import { parseNotificationRules } from "@heycapy/core/rules/parse";
import type { Draft } from "./draft";
import { clockFor, type Person } from "./people";

type DraftContext = { bucket: SyncedBucket; people: Person[]; now: Date };

const timed = ({ due, urgent, urgentTime }: Draft) => ({ deadline: due, urgent, urgentTime });

export function withUrgentTime(before: Draft, after: Draft, input: DraftContext): Draft {
  const { bucket, people, now } = input;
  const zone = clockFor(people, after.assigned);
  const { notifyAt } = parseNotificationRules(bucket.notificationsRules);
  const context: UrgentContext = { zone, notifyAt, now };
  // Its time was taken off by hand
  if (after.urgent && before.urgent && after.duePicked && isDay(after.due) && !isDay(before.due)) {
    return { ...after, urgent: false, urgentTime: null };
  }
  const { deadline, urgentTime } = settled(timed(before), timed(after), context);
  if (deadline === after.due && urgentTime === after.urgentTime) return after;
  const dueBefore =
    after.urgent || after.dueBefore === null
      ? after.dueBefore
      : withoutUrgentTime(after.dueBefore, after.urgentTime, zone);
  return { ...after, due: deadline, dueBefore, urgentTime };
}

const isDay = (due: string) => due !== "" && !due.includes("T");
