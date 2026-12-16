import type { RecurringConfig } from "@heycapy/core/rules/schemas";

export const HASH_WHEN = [
  { id: "today", days: 0 },
  { id: "tomorrow", days: 1 },
] as const;

export const HASH_WEEKEND = { id: "weekend", weekday: 6 } as const;

export const HASH_WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export const HASH_WEEKDAY_MIN_QUERY = 2;

export const HASH_TIMES = [
  { label: "9 am", hour: 9 },
  { label: "noon", hour: 12 },
  { label: "3 pm", hour: 15 },
  { label: "6 pm", hour: 18 },
] as const;

export const HASH_TYPED_TIME = /^(\d{1,2})(?::(\d{2}))?(am|pm)?$/;

export const WEEKEND = [6, 0] as const;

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
