import { MAX_REMINDERS_PER_ITEM, NO_REMINDERS, WHEN_DUE } from "./constants";
import { withReminder } from "./custom";

export const earlyOf = (reminders: number[]): number[] =>
  reminders.filter((mins) => mins !== WHEN_DUE);

// One place is kept for the reminder when it is due
export const isFull = (reminders: number[]): boolean =>
  earlyOf(reminders).length >= MAX_REMINDERS_PER_ITEM - 1;

// An early reminder comes on top of the one when it is due
export const withEarly = (reminders: number[], mins: number): number[] =>
  withReminder(withReminder(reminders, mins), WHEN_DUE);

export const withoutEarly = (reminders: number[], mins: number): number[] =>
  withReminder(
    reminders.filter((m) => m !== mins),
    WHEN_DUE
  );

export const withNoneToggled = (reminders: number[]): number[] =>
  reminders.length === 0 ? [WHEN_DUE] : [];

export function remindersText(reminders: number[]): string {
  if (reminders.length === 0) return NO_REMINDERS;
  const early = earlyOf(reminders).length;
  return early === 0 ? "only when it's due" : `${early} set`;
}
