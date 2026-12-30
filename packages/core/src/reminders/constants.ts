export const OVERDUE_FIRST_ALERT_DEFAULT_MINS = 60;
// When an all-day item reminds, unless the bucket sets its own time
export const ALL_DAY_REMINDER_MINS = 9 * 60;
export const ALL_DAY_REMINDER_CLOCK = "09:00";
// Moving a time out of one blocked window can land it in another, so it takes a few jumps,
// real settings need 1–2, and the limit stops a day with no allowed time from looping forever
export const MAX_DELIVERY_WINDOW_JUMPS = 4;
export const MAX_REMINDERS_PER_ITEM = 4;
// The reminder at the deadline itself
export const WHEN_DUE = 0;
export const NO_REMINDERS = "no reminders";
export const MAX_REMINDER_OFFSET_MINS = 90 * 24 * 60;

export const QUICK_REMIND_OPTIONS = [
  { value: "15", label: "15 min" },
  { value: "30", label: "30 min" },
  { value: "60", label: "1 hour" },
  { value: "tomorrow", label: "Tomorrow" },
] as const;

export type QuickRemindChoice = (typeof QUICK_REMIND_OPTIONS)[number]["value"];
export const QUICK_REMIND_VALUES = [
  "15",
  "30",
  "60",
  "tomorrow",
] as const satisfies readonly QuickRemindChoice[];
export const DEFAULT_REMINDER_BUTTONS: QuickRemindChoice[] = ["60", "tomorrow"];

// Largest first, so a reminder is named in the biggest unit that fits exactly
export const REMINDER_UNITS = [
  { mins: 7 * 24 * 60, name: "week" },
  { mins: 24 * 60, name: "day" },
  { mins: 60, name: "hour" },
  { mins: 1, name: "min" },
] as const;
export const CUSTOM_REMINDER_UNITS = [...REMINDER_UNITS].reverse();
// The early reminders offered, in minutes before the deadline
export const REMINDER_PRESETS = [15, 30, 60, 120, 1440, 2880, 10080];
