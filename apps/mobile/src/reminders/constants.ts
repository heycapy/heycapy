// iOS keeps the 64 soonest and drops the rest
export const MAX_SCHEDULED = 64;
export const REMINDERS_STORAGE_KEY = "reminders";
export const REMINDER_CHANNEL = { id: "reminders", name: "Reminders" } as const;
export const REMINDER_CHOICES = ["on", "off"] as const;
export type ReminderChoice = (typeof REMINDER_CHOICES)[number];

export const REMINDER_OFFER = "get reminders on this phone, also without a connection?";
export const REMINDERS_BLOCKED =
  "notifications are off for this app in the phone's settings, so no reminders can show";
export const REMINDERS_FAILED = "this phone couldn't set up your reminders, it will try again";
