import { UNSET_TIMEZONE } from "../timezones";

type Assignable = { userId: number; isYou: boolean; timezone: string };

// A time is read on someone else's clock only when the item is for that one person. null is your own
export function assigneeClock(members: Assignable[], assigneeIds: number[]): string | null {
  if (assigneeIds.length !== 1) return null;
  const only = members.find((m) => m.userId === assigneeIds[0]);
  return !only || only.isYou || only.timezone === UNSET_TIMEZONE ? null : only.timezone;
}
