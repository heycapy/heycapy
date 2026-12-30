import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { inputsFor } from "@heycapy/core/reminders/plan";
import { reminderBase } from "@heycapy/core/reminders/schedule";
import type { WireReminderSettings } from "@heycapy/core/sync/wire";
import { localDateToDate } from "@heycapy/core/time/zoned";
import { LAST_MINUTE } from "./constants";
import type { Draft } from "./draft";
import { clockFor, type Person } from "./people";
import { draftItem } from "./reminder-times";
import { allDay, minutesOf, todayIn, withMinutes, type Minutes, type When } from "./when";

type UrgentContext = {
  bucket: SyncedBucket;
  people: Person[];
  settings: WireReminderSettings | undefined;
  now: Date;
};

const hasTime = (due: When) => due.includes("T");

// When all-day items ring, or the next full hour once that is over today
function ringingTime(day: string, zone: string, context: UrgentContext): Minutes {
  const { bucket, settings, now } = context;
  const { rules } = inputsFor(draftItem(day, zone, []), bucket, settings, zone);
  const at = reminderBase(localDateToDate(day, zone), rules.notifyAt, zone).toISOString();
  const usual = minutesOf(at, zone) ?? 0;
  const current = minutesOf(now.toISOString(), zone) ?? 0;
  if (day !== todayIn(now, zone) || usual > current) return usual;
  return Math.min((Math.floor(current / 60) + 1) * 60, LAST_MINUTE);
}

function filled(draft: Draft, zone: string, context: UrgentContext): Draft {
  const day = allDay(draft.due, zone);
  const time = ringingTime(day, zone, context);
  return { ...draft, due: withMinutes(day, time, zone, context.now), urgentTime: time };
}

function emptied(draft: Draft, zone: string): Draft {
  const without = (due: When) =>
    hasTime(due) && minutesOf(due, zone) === draft.urgentTime ? allDay(due, zone) : due;
  return {
    ...draft,
    due: without(draft.due),
    dueBefore: draft.dueBefore === null ? null : without(draft.dueBefore),
    urgentTime: null,
  };
}

// An alarm needs a time to ring at, so urgent brings one along and takes only that one off again
export function withUrgentTime(before: Draft, after: Draft, context: UrgentContext): Draft {
  const zone = clockFor(context.people, after.assigned);
  if (!after.urgent) return after.urgentTime === null ? after : emptied(after, zone);
  if (after.due === "") return after;
  if (hasTime(after.due)) {
    const ours = after.urgentTime !== null && minutesOf(after.due, zone) === after.urgentTime;
    const moved = after.due !== before.due;
    const over = new Date(after.due) <= context.now;
    return ours && moved && over ? filled(after, zone, context) : after;
  }
  if (before.urgent && hasTime(before.due) && after.duePicked) {
    return { ...after, urgent: false, urgentTime: null };
  }
  // One from the web may ring without a time of its own, which stays until urgent is turned on here
  const kept = before.urgent && before.due !== "" && !hasTime(before.due);
  return kept ? after : filled(after, zone, context);
}
