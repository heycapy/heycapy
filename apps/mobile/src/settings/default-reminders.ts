import { reminderName } from "@/item-form/reminder-times";

export function remindersText(reminders: number[]): string {
  const [first] = reminders;
  if (first === undefined) return "never";
  return reminders.length === 1 ? reminderName(first, false) : `${reminders.length} times`;
}
