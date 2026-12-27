import Storage from "expo-sqlite/kv-store";
import { REMINDER_CHOICES, REMINDERS_STORAGE_KEY, type ReminderChoice } from "./constants";

// undefined until the person has picked
export function savedChoice(): ReminderChoice | undefined {
  const saved = Storage.getItemSync(REMINDERS_STORAGE_KEY);
  return REMINDER_CHOICES.find((choice) => choice === saved);
}

export function saveChoice(choice: ReminderChoice): void {
  Storage.setItemSync(REMINDERS_STORAGE_KEY, choice);
}
