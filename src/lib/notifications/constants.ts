import {
  QUICK_REMIND_OPTIONS,
  QUICK_REMIND_VALUES,
  type QuickRemindChoice,
} from "@heycapy/core/reminders/constants";

export const QUEUE_DEFAULT_MAX_ATTEMPTS = 3;
export const QUEUE_PROCESS_BATCH_SIZE = 50;
export const QUEUE_RETRY_DELAY_MINS = [1, 5, 15] as const;
export const QUEUE_SENDING_LEASE_MS = 10 * 60 * 1000;
export const DELIVERY_TIMEOUT_MS = 30_000;
export const NOT_RECIPIENT_ERROR = "no longer reminded about this item";
export const SMTP_DEFAULT_PORT = 587;
export const SMTP_SSL_PORT = 465;
export const NO_NOTIFICATION_SMTP_ERROR =
  "reminder emails need your own email account (smtp), set it up in tweaks";
// a reminder older than a day is stale, the push service drops it instead of delivering late
export const PUSH_TTL_SECONDS = 24 * 60 * 60;
export const PUSH_DEVICE_NAME_MAX_LENGTH = 60;
export const PUSH_DEVICES_MAX = 20;
export const CHANNEL_FAILURE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export const WEBHOOK_RATE_LIMIT_MAX = 120;
export const WEBHOOK_RATE_LIMIT_WINDOW_MS = 60_000;

export function reminderButtonLabel(choice: QuickRemindChoice): string {
  return QUICK_REMIND_OPTIONS.find((o) => o.value === choice)?.label.toLowerCase() ?? choice;
}

export const PUSH_REMIND_BUTTONS = 1;
export const NTFY_REMIND_BUTTONS = 2;
export const EMAIL_REMIND_BUTTONS = QUICK_REMIND_VALUES.length;
export const REMINDER_ACTION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const RESCHEDULE_DAY_LABELS = {
  today: "Today",
  tomorrow: "Tomorrow",
  this_week: "Next week",
  end_of_month: "End of month",
} as const;

export const TELEGRAM_KEYBOARD = [
  ["➕ Add", "📝 List"],
  ["📋 Today", "⚠️ Overdue"],
] as const;

export const TELEGRAM_LIST_PAGE_SIZE = 6;

export const TELEGRAM_BUCKET_GONE =
  "That bucket isn't yours to add to any more. Nothing was added.";
