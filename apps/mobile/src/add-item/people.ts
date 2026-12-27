import { assigneeClock } from "@heycapy/core/items/clock";
import type { StoredRecord } from "@heycapy/core/sync/types";
import { browserTimezone, moveClock } from "@heycapy/core/time/editor";
import { UNSET_TIMEZONE } from "@heycapy/core/timezones";
import { NAMELESS } from "./constants";
import type { When } from "./when";

export type Person = { userId: number; name: string; isYou: boolean; timezone: string };
// null for everyone, whoever that is by the time the item is added
export type Assigned = number[] | null;

// You first, then by name
export function peopleIn(records: StoredRecord[], bucketId: number, me: number): Person[] {
  const people = records.flatMap((r) => {
    if (r.entity !== "bucket_member" || r.data.bucketId !== bucketId) return [];
    const { userId, username, timezone = UNSET_TIMEZONE } = r.data;
    const isYou = userId === me;
    return [{ userId, name: isYou ? "you" : (username ?? NAMELESS), isYou, timezone }];
  });
  return people.sort((a, b) => Number(b.isYou) - Number(a.isYou) || a.name.localeCompare(b.name));
}

// Someone picked earlier may have left the bucket since
export const assignedIds = (people: Person[], assigned: Assigned): number[] =>
  people.map((p) => p.userId).filter((id) => assigned === null || assigned.includes(id));

export function toggled(people: Person[], assigned: Assigned, userId: number): Assigned {
  const before = assignedIds(people, assigned);
  const next = before.includes(userId) ? before.filter((id) => id !== userId) : [...before, userId];
  return next.length === people.length ? null : next;
}

export const otherClock = (people: Person[], assigned: Assigned): string | null =>
  assigneeClock(people, assignedIds(people, assigned));

export const clockFor = (people: Person[], assigned: Assigned): string =>
  otherClock(people, assigned) ?? browserTimezone();

// 9:00 stays 9:00 when the clock it is read on changes
export function withAssigned(
  draft: { due: When; assigned: Assigned },
  people: Person[],
  assigned: Assigned
): { due: When; assigned: Assigned } {
  const due = moveClock(draft.due, clockFor(people, draft.assigned), clockFor(people, assigned));
  return { due, assigned };
}
