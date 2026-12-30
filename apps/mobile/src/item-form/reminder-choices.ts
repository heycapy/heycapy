import { MAX_REMINDERS_PER_ITEM } from "@heycapy/core/reminders/constants";
import { describeReminder, withReminder } from "@heycapy/core/reminders/custom";
import type { MenuChoice } from "@/components/Menu";
import { NO_REMINDERS, REMINDER_CHOICES, WHEN_DUE } from "./constants";

const earlyOf = (reminders: number[]) => reminders.filter((mins) => mins !== WHEN_DUE);

// One place is kept for the reminder when it is due
export const isFull = (reminders: number[]): boolean =>
  earlyOf(reminders).length >= MAX_REMINDERS_PER_ITEM - 1;

// An early reminder comes on top of the one when it is due
export const withEarly = (reminders: number[], mins: number): number[] =>
  withReminder(withReminder(reminders, mins), WHEN_DUE);

const withoutEarly = (reminders: number[], mins: number): number[] =>
  withReminder(
    reminders.filter((m) => m !== mins),
    WHEN_DUE
  );

type ReminderChoicesInput = { reminders: number[]; onChange: (reminders: number[]) => void };

// Those that aren't among the usual ones are offered too, so they can be taken off
export function reminderChoices({ reminders, onChange }: ReminderChoicesInput): MenuChoice[] {
  const none = reminders.length === 0;
  const offered = [...new Set([...REMINDER_CHOICES, ...earlyOf(reminders)])].sort((a, b) => a - b);
  return [
    { label: NO_REMINDERS, picked: none, onPick: () => onChange(none ? [WHEN_DUE] : []) },
    ...offered.map((mins) => {
      const picked = reminders.includes(mins);
      return {
        label: describeReminder(mins, false),
        picked,
        disabled: isFull(reminders) && !picked,
        onPick: () => onChange(picked ? withoutEarly(reminders, mins) : withEarly(reminders, mins)),
      };
    }),
  ];
}

export function remindersText(reminders: number[]): string {
  if (reminders.length === 0) return NO_REMINDERS;
  const early = earlyOf(reminders).length;
  return early === 0 ? "only when it's due" : `${early} set`;
}
