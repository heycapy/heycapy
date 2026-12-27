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

export const MAX_REPEAT_INTERVAL = 999;
export const FIRST_REMINDER_UNIT_MINS = 60;
// The reminders offered before any others, in minutes before
export const REMINDER_CHOICES = [0, 15, 60, 1440, 10080];

// The times offered next to the days, in minutes since midnight
export const TIME_CHOICES = [9 * 60, 12 * 60, 15 * 60, 18 * 60, 21 * 60];
export const DAYS_OFFERED = 7;
export const LAST_MINUTE = 24 * 60 - 1;
// How long a repeat runs when it gets an end, until another day is picked
export const FIRST_END_DAYS = 30;

export const MORNING = { hour: "9", min: "00", ampm: "am" } as const;

export const ITEM_GONE = "this item was deleted or moved, so it can't be saved";
export const LEAVE_EDIT = {
  title: "this can't be saved yet",
  message: "leaving now loses your changes to this item",
  leave: "discard changes",
  stay: "keep editing",
};
