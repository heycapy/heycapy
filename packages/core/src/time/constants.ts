// Indexed like Date.getDay(): 0 = Sunday
export const WEEKDAY_SHORT_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const WEEKDAY_NAMES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];
export const WORK_WEEK = [1, 2, 3, 4, 5];
export const WEEKEND = [6, 0];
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
