import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_STATUS } from "@heycapy/core/items/constants";
import { describeReminder } from "@heycapy/core/reminders/custom";
import { inputsFor } from "@heycapy/core/reminders/plan";
import { nextDeadlineReminder, reminderBase } from "@heycapy/core/reminders/schedule";
import type { WireReminderSettings } from "@heycapy/core/sync/wire";
import { deadlineDate } from "@heycapy/core/time/editor";
import { localDateToDate } from "@heycapy/core/time/zoned";
import type { Draft } from "./draft";
import { assignedIds, clockFor, otherClock, type Assigned, type Person } from "./people";
import { clockText, dayName, minutesOf, todayIn, type When } from "./when";

// Where a reminder that many minutes before lands. The day is left out when it is the item's own
export type ReminderTime = { day: string | null; clock: string };
export type ReminderTimes = (mins: number) => ReminderTime | null;

type ReminderTimesInput = {
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  settings: WireReminderSettings | undefined;
  now: Date;
};

export const draftItem = (due: When, zone: string, reminderOffsets: number[]) => ({
  deadline: due.includes("T") ? new Date(due) : localDateToDate(due, zone),
  deadlineTimezone: zone,
  status: ITEM_STATUS.active,
  remindNotBefore: null,
  notifiedAt: null,
  overdueNotifiedAt: null,
  reminderOffsets,
});

// By the rules the reminders go out by, so "remind at" and quiet hours are in it
export function reminderTimes(input: ReminderTimesInput): ReminderTimes {
  const { bucket, people, draft, settings, now } = input;
  const { due } = draft;
  const zone = clockFor(people, draft.assigned);
  // Someone else's quiet hours are not known here
  const own = otherClock(people, draft.assigned) ? undefined : settings;
  return (mins) => {
    if (!due) return null;
    const at = nextDeadlineReminder(
      inputsFor(draftItem(due, zone, [mins]), bucket, own, zone)
    )?.toISOString();
    if (!at) return null;
    const day = deadlineDate(at, zone);
    return {
      day: day === deadlineDate(due, zone) ? null : dayName(day, zone, now),
      clock: clockText(minutesOf(at, zone) ?? 0),
    };
  };
}

// The time today at which an urgent item would have rung, once that is over
export function missedAlarm(input: ReminderTimesInput): string | null {
  const { bucket, people, draft, settings, now } = input;
  const { due, urgent, assigned } = draft;
  const zone = clockFor(people, assigned);
  if (!urgent || !due || !remindsYou(people, assigned)) return null;
  if (deadlineDate(due, zone) !== todayIn(now, zone)) return null;
  const { deadline, rules, timezone, deadlineTimezone } = inputsFor(
    draftItem(due, zone, []),
    bucket,
    settings,
    zone
  );
  if (!deadline) return null;
  const at = reminderBase(deadline, rules.notifyAt, timezone, deadlineTimezone);
  return at > now ? null : clockText(minutesOf(at.toISOString(), zone) ?? 0);
}

// "tomorrow at 3 pm", "on tue 29 dec at 3 pm"
export function reminderMoment({ day, clock }: ReminderTime): string {
  if (!day) return `at ${clock}`;
  return `${day.includes(" ") ? "on " : ""}${day} at ${clock}`;
}

export const remindsYou = (people: Person[], assigned: Assigned): boolean => {
  const ids = assignedIds(people, assigned);
  return people.some(({ userId, isYou }) => isYou && ids.includes(userId));
};

export const reminderName = (mins: number, allDay: boolean): string =>
  mins === 0 && !allDay ? "when it's due" : describeReminder(mins, allDay);

// Next to the name "early reminder", which "when it's due" alone would contradict
export function remindersText(reminders: number[], allDay: boolean): string {
  const [first] = reminders;
  if (first === undefined) return "no reminder";
  if (reminders.length > 1) return `${reminders.length} times`;
  return first === 0 && !allDay ? "only when it's due" : reminderName(first, allDay);
}
