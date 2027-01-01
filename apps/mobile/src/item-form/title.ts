import { findTitleDate } from "@heycapy/core/items/title-date";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { deadlineDate, moveClock } from "@heycapy/core/time/editor";
import { titleOf, withDue, withRepeat, type Draft } from "./draft";
import { weekdayOf } from "@heycapy/core/time/day";
import { clockFor, type Assigned, type Person } from "./people";
import { findTitleRepeat } from "./typed-repeat";
import { dayAfter, todayIn, withDay, type When } from "./when";

const DAYS_ON = [0, 1, 2, 3, 4, 5, 6];

// Moved on to the first day the repeat falls on, from today without a date
function withFirstDay(due: When, { weekdays }: RecurringConfig, zone: string, now: Date): When {
  const today = todayIn(now, zone);
  const from = due ? deadlineDate(due, zone) : today;
  const first = weekdays?.length
    ? DAYS_ON.map((days) => dayAfter(from, days)).find((day) => weekdays.includes(weekdayOf(day)))
    : from;
  return withDay(due, first ?? from, "optional", zone, now);
}

// A date or a repeat typed in the title is set, until one is picked by hand
export function withTitle(draft: Draft, title: string, zone: string, now: Date): Draft {
  const repeat = draft.repeatPicked ? null : findTitleRepeat(title);
  const date = draft.duePicked ? null : findTitleDate(repeat?.dated ?? title, now, zone);
  const recurring = repeat?.config ?? (draft.repeatTyped ? draft.usualRepeat : draft.recurring);
  const before = draft.dueBefore ?? draft.due;
  const start = repeat && !draft.duePicked ? withFirstDay(before, repeat.config, zone, now) : null;
  const typed = date?.deadline ?? start;
  const due = typed ?? before;
  return {
    ...draft,
    title,
    repeatTyped: repeat !== null,
    dueBefore: typed === null ? null : before,
    ...withRepeat(due, due ? recurring : null, zone),
  };
}

export function withPickedDue(draft: Draft, due: When, zone: string): Draft {
  const typed = draft.dueBefore !== null;
  const sameDay = due !== "" && deadlineDate(due, zone) === deadlineDate(draft.due, zone);
  // "call friday" with only a time picked still means that friday, so its words have done their work
  const settled: Draft =
    typed && sameDay
      ? {
          ...draft,
          title: titleOf(draft),
          repeatPicked: draft.repeatPicked || draft.repeatTyped,
          repeatTyped: false,
        }
      : draft;
  // Taking the date off took the bucket's own repeat with it
  const recurring = !settled.due && !settled.repeatPicked ? settled.usualRepeat : settled.recurring;
  return {
    ...settled,
    duePicked: true,
    dueBefore: null,
    ...withDue({ due: settled.due, recurring }, due, zone),
  };
}

export function withPickedRepeat(
  draft: Draft,
  recurring: RecurringConfig | null,
  zone: string,
  now: Date
): Draft {
  // A day nobody asked for gives way to the repeat's own
  const asked = draft.due !== "" && (draft.duePicked || draft.dueBefore !== null);
  const due = recurring && !asked ? withFirstDay(draft.due, recurring, zone, now) : draft.due;
  return {
    ...draft,
    repeatPicked: true,
    repeatTyped: false,
    ...withRepeat(due, recurring, zone),
  };
}

// A draft can be opened again on a later day, when "today" and "friday" are other dates
export function withFreshDay(draft: Draft, due: When, zone: string, now: Date): Draft {
  if (draft.duePicked) return draft;
  const recurring = draft.repeatPicked ? draft.recurring : null;
  const fresh = {
    ...draft,
    due,
    dueBefore: null,
    recurring: draft.usualRepeat,
    repeatTyped: false,
  };
  const repeated = recurring ? withPickedRepeat(fresh, recurring, zone, now) : fresh;
  return withTitle(repeated, draft.title, zone, now);
}

// 9:00 stays 9:00 when the clock it is read on changes, and a typed date is read again on it
function onClock(draft: Draft, before: string, zone: string, now: Date): Draft {
  const moved = {
    ...draft,
    due: moveClock(draft.due, before, zone),
    dueBefore: draft.dueBefore === null ? null : moveClock(draft.dueBefore, before, zone),
  };
  return withTitle(moved, draft.title, zone, now);
}

export const withAssigned = (draft: Draft, people: Person[], assigned: Assigned, now: Date) =>
  onClock(
    { ...draft, assigned },
    clockFor(people, draft.assigned),
    clockFor(people, assigned),
    now
  );

// People and fields belong to a bucket, so those start again in the next one
// `usual` is the new bucket's date and repeat, for a draft that has none of its own
export function withBucketChanged(
  draft: Draft,
  people: Person[],
  next: Person[],
  usual: Pick<Draft, "due" | "usualRepeat">,
  now: Date
): Draft {
  const zone = clockFor(next, null);
  const moved = onClock(
    {
      ...draft,
      assigned: null,
      properties: {},
      usualRepeat: usual.usualRepeat,
      recurring:
        draft.repeatPicked || draft.repeatTyped || !draft.due ? draft.recurring : usual.usualRepeat,
    },
    clockFor(people, draft.assigned),
    zone,
    now
  );
  return withFreshDay(moved, usual.due, zone, now);
}
