import { NO_REMINDERS } from "@heycapy/core/reminders/constants";
import { describeReminder } from "@heycapy/core/reminders/custom";
import {
  earlyOf,
  isFull,
  withEarly,
  withNoneToggled,
  withoutEarly,
} from "@heycapy/core/reminders/early";
import type { MenuChoice } from "@/components/Menu";
import { REMINDER_CHOICES } from "./constants";

type ReminderChoicesInput = { reminders: number[]; onChange: (reminders: number[]) => void };

// Those that aren't among the usual ones are offered too, so they can be taken off
export function reminderChoices({ reminders, onChange }: ReminderChoicesInput): MenuChoice[] {
  const offered = [...new Set([...REMINDER_CHOICES, ...earlyOf(reminders)])].sort((a, b) => a - b);
  return [
    {
      label: NO_REMINDERS,
      picked: reminders.length === 0,
      onPick: () => onChange(withNoneToggled(reminders)),
    },
    ...offered.map((mins) => {
      const picked = reminders.includes(mins);
      return {
        label: describeReminder(mins),
        picked,
        disabled: isFull(reminders) && !picked,
        onPick: () => onChange(picked ? withoutEarly(reminders, mins) : withEarly(reminders, mins)),
      };
    }),
  ];
}
