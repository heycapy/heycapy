export const SAVE_FAILED = "couldn't keep the item on this phone · check that it has free space";
export const BUCKET_GONE = "this bucket is gone, or you can't change it any more";
// A member who has not picked a name
export const NAMELESS = "someone";
export const TITLE_MISSING = "give it a title first";

// Indexed like Date.getDay(). Short names are left out of titles when they are also words, like "sat"
export const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;
export const MONTH_NAMES = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
] as const;

// How much of the screen the open detail may take
export const PANEL_HEIGHT = 0.6;
// And what is left for the bucket's own fields above the keyboard
export const FIELDS_HEIGHT = 0.22;
export const NOTES_HEIGHT = 96;

export const REPEAT_WHEEL_MAX = 99;
// The units on the reminder's wheel, and how far the amount goes for each
export const REMINDER_UNITS = [
  { mins: 1, label: "minute", max: 120 },
  { mins: 60, label: "hour", max: 48 },
  { mins: 24 * 60, label: "day", max: 90 },
  { mins: 7 * 24 * 60, label: "week", max: 12 },
] as const;
export const FIRST_REMINDER = { amount: 30, unit: 1 };
// The early reminders offered before any others, in minutes before
export const REMINDER_CHOICES = [15, 60, 1440, 10080];
export const WHEN_DUE = 0;
export const NO_REMINDERS = "no reminders";

// What the day and time menus offer before "custom…", the times in minutes since midnight
export const DAY_CHOICES = [
  { label: "today", days: 0 },
  { label: "tomorrow", days: 1 },
  { label: "in a week", days: 7 },
  { label: "in 2 weeks", days: 14 },
  { label: "in 30 days", days: 30 },
] as const;
export const TIME_CHOICES = [8, 9, 12, 15, 17, 18, 21].map((hour) => hour * 60);
export const LAST_MINUTE = 24 * 60 - 1;
// How long a repeat runs when it gets an end, until another day is picked
export const FIRST_END_DAYS = 30;
export const NEVER_ENDS = "never";
export const END_CHOICES = [
  { label: "in 1 month", months: 1 },
  { label: "in 3 months", months: 3 },
  { label: "in 6 months", months: 6 },
  { label: "in 1 year", months: 12 },
] as const;

export const MORNING = { hour: "9", min: "00", ampm: "am" } as const;

export const ITEM_GONE = "this item was deleted or moved, so it can't be saved";
export const LEAVE_EDIT = {
  title: "this can't be saved yet",
  message: "leaving now loses your changes to this item",
  leave: "discard changes",
  stay: "keep editing",
};
