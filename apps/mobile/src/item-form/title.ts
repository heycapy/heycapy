import { findTitleDate } from "@heycapy/core/items/title-date";
import { moveClock } from "@heycapy/core/time/editor";
import { withDue, type Draft } from "./draft";
import { clockFor, type Assigned, type Person } from "./people";

// A date typed in the title sets the due date, until one is picked by hand
export function withTitle(draft: Draft, title: string, zone: string, now: Date): Draft {
  if (draft.duePicked) return { ...draft, title };
  const found = findTitleDate(title, now, zone);
  if (found) {
    const dueBefore = draft.dueBefore ?? draft.due;
    return { ...draft, title, dueBefore, ...withDue(draft, found.deadline, zone) };
  }
  if (draft.dueBefore === null) return { ...draft, title };
  return { ...draft, title, dueBefore: null, ...withDue(draft, draft.dueBefore, zone) };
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
export const withBucketChanged = (draft: Draft, people: Person[], next: Person[], now: Date) =>
  onClock(
    { ...draft, assigned: null, properties: {} },
    clockFor(people, draft.assigned),
    clockFor(next, null),
    now
  );
