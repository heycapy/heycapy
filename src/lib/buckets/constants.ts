import type { BucketKind } from "@heycapy/core/buckets/new";

export const SETTING_LABELS: Record<string, string> = {
  sortBy: "sort by",
  drag: "allow drag",
  readonly: "read only",
  showCompleted: "show completed",
  defaultDeadlineOffsetDays: "default deadline offset",
  recurrenceMode: "repeating items",
  medium: "channels",
  reminderButtons: "reminder buttons",
  notifyAt: "all-day time",
  defaultReminders: "early reminders",
  repeat: "repeat until it's done",
  notifyOnArrival: "notify on arrival",
  notifyWhenOverdue: "overdue alert",
  overdueRepeatHours: "overdue repeat",
  overdueFirstAlertMins: "first overdue alert",
};

export const INVITE_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const INVITE_TTL_MS = 48 * 60 * 60 * 1000;
export const INVITE_ACTIVE_MAX = 10;
export const BUCKET_MEMBERS_MAX = 5;
export const INVITE_FAIL_MAX = 5;
export const INVITE_LOCKOUT_MS = 15 * 60 * 1000;

export const MEMBER_ERRORS = {
  not_found: "That person isn't in this bucket.",
  not_owner: "Only the owner can do that.",
  is_owner: "The owner can't be removed or leave. Make someone else the owner first.",
  name_taken: "They already have a bucket with this name. Rename this one first.",
} as const;

export const JOIN_ERRORS = {
  locked: "Too many wrong codes. Try again in 15 minutes.",
  invalid: "That code isn't valid or has expired.",
  full: "That bucket is full.",
} as const;

export const INVITE_GONE = "That invite is already used or gone.";

// The built-in template behind each kind the app offers
export const KIND_TEMPLATES: Record<BucketKind, string> = {
  blank: "Blank",
  reminders: "Reminders",
  subscriptions: "Subscriptions",
  todo: "Todo",
  work: "Work",
};
