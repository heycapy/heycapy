import type { RecurringConfig } from "../rules/schemas";
import { WEEKEND } from "../time/constants";

export const ITEM_STATUS = {
  active: "active",
  completed: "completed",
  missed: "missed",
} as const;

// No longer open: done, or a repeating occurrence that passed without being done
export const CLOSED_ITEM_STATUSES: readonly string[] = [ITEM_STATUS.completed, ITEM_STATUS.missed];

export const ITEM_TITLE_MAX_LENGTH = 500;
// Shown in the app as notes
export const ITEM_DESCRIPTION_MAX_LENGTH = 2000;

export const DATE_SHORTCUTS = [
  { label: "today", days: 0 },
  { label: "tomorrow", days: 1 },
  { label: "next week", days: 7 },
] as const;

export const LAST_DAY_OF_MONTH = 31;

// An item's row says "in 2d" in the normal text colour up to here, muted after
export const DUE_NEAR_DAYS = 2;
// Within this many days the row names the weekday, further out the date
export const DUE_WEEKDAY_DAYS = 6;

export const RECURRING_FREQUENCIES = [
  { value: "daily", label: "day" },
  { value: "weekly", label: "week" },
  { value: "monthly", label: "month" },
  { value: "yearly", label: "year" },
] as const;

// What a repeat starts as before anything is picked
export const CUSTOM_REPEAT: RecurringConfig = {
  enabled: true,
  frequency: "monthly",
  interval: 1,
  endDate: null,
};

export const REPEAT_PRESETS = [
  {
    id: "daily",
    label: "every day",
    config: { enabled: true, frequency: "daily", interval: 1, endDate: null },
  },
  {
    id: "weekend",
    label: "every weekend",
    config: {
      enabled: true,
      frequency: "weekly",
      interval: 1,
      endDate: null,
      weekdays: [...WEEKEND],
    },
  },
] as const satisfies readonly { id: string; label: string; config: RecurringConfig }[];

export type RepeatPresetId = (typeof REPEAT_PRESETS)[number]["id"];

// Dates typed into an item's title
// Short day names that are also everyday words ("sat exam", "sun cream"), typed alone they're left as text
export const TITLE_DATE_AMBIGUOUS_WORDS = ["sat", "sun", "wed", "now"];
// Removed with the date so "pay rent by friday" becomes "pay rent"
export const TITLE_DATE_LEAD_WORDS = ["by", "on", "at", "due", "before"];
// A time of day given in words, the date library's time for it is kept
export const TITLE_DATE_TIME_WORDS = /\b(morning|afternoon|evening|tonight|night)\b/i;
// The library's "morning" is 6am, ours matches the 9am a picked date starts at
export const TITLE_DATE_MORNING = /\bmorning\b/i;
export const TITLE_DATE_MORNING_HOUR = 9;
// How the date library marks a time counted from now, like "in 30 min"
export const TITLE_DATE_FROM_NOW = "result/relativeDateAndTime";
