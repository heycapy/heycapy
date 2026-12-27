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
export function withAssigned(draft: Draft, people: Person[], assigned: Assigned, now: Date): Draft {
  const before = clockFor(people, draft.assigned);
  const zone = clockFor(people, assigned);
  const moved = {
    ...draft,
    assigned,
    due: moveClock(draft.due, before, zone),
    dueBefore: draft.dueBefore === null ? null : moveClock(draft.dueBefore, before, zone),
  };
  return withTitle(moved, draft.title, zone, now);
}
