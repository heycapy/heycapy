export const REMINDER_BATCH_SIZE = 100;
export const REMINDER_MAX_BATCHES_PER_RUN = 50;
export const REMINDER_RETRY_DELAY_MS = 5 * 60 * 1000;
export const RECONCILE_BATCH_SIZE = 500;
// Largest first, so a reminder is named in the biggest unit that fits exactly
export const REMINDER_UNITS = [
  { mins: 7 * 24 * 60, name: "week" },
  { mins: 24 * 60, name: "day" },
  { mins: 60, name: "hour" },
  { mins: 1, name: "min" },
] as const;
// A time for someone else in these hours (on their clock) gets a soft warning in the item editor
export const NIGHT_FROM_HOUR = 22;
export const NIGHT_TO_HOUR = 7;
