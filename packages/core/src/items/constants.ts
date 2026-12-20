export const ITEM_STATUS = {
  active: "active",
  completed: "completed",
  missed: "missed",
} as const;

// No longer open: done, or a repeating occurrence that passed without being done
export const CLOSED_ITEM_STATUSES: readonly string[] = [ITEM_STATUS.completed, ITEM_STATUS.missed];

export const DATE_SHORTCUTS = [
  { label: "today", days: 0 },
  { label: "tomorrow", days: 1 },
  { label: "next week", days: 7 },
] as const;

export const LAST_DAY_OF_MONTH = 31;
