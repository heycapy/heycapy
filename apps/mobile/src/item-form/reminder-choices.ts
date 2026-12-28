import { MAX_REMINDERS_PER_ITEM } from "@heycapy/core/reminders/constants";
import { withReminder } from "@heycapy/core/reminders/custom";
import type { MenuChoice } from "@/components/Menu";
import { REMINDER_CHOICES } from "./constants";
import { reminderName } from "./reminder-times";

export const isFull = (reminders: number[]): boolean => reminders.length >= MAX_REMINDERS_PER_ITEM;

type ReminderChoicesInput = {
  reminders: number[];
  allDay: boolean;
  onChange: (reminders: number[]) => void;
};

// Those that aren't among the usual ones are offered too, so they can be taken off
export function reminderChoices(input: ReminderChoicesInput): MenuChoice[] {
  const { reminders, allDay, onChange } = input;
  const offered = [...new Set([...REMINDER_CHOICES, ...reminders])].sort((a, b) => a - b);
  return offered.map((mins) => {
    const picked = reminders.includes(mins);
    return {
      label: reminderName(mins, allDay),
      picked,
      disabled: isFull(reminders) && !picked,
      onPick: () =>
        onChange(picked ? reminders.filter((m) => m !== mins) : withReminder(reminders, mins)),
    };
  });
}
