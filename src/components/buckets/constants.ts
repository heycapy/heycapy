import type { IconName } from "@/components/ui/icons";

import { CURRENCIES, type RecurrenceMode, type StatusDef } from "@heycapy/core/rules/schemas";
import type { BucketMember } from "@/lib/buckets/members";
import type { QuickRemindChoice } from "@heycapy/core/reminders/constants";
import { ITEM_STATUS } from "@heycapy/core/items/constants";
import { every, type RepeatChoice } from "@heycapy/core/items/repeat-choices";
import { WEEKEND } from "@heycapy/core/time/constants";

export type SortBy = "deadline" | "created_at" | "manual";
export type NotificationMedium = "ntfy" | "email" | "telegram" | "push";
export const EVERY_WEEKEND: RepeatChoice = {
  label: "every weekend",
  config: every("weekly", { weekdays: WEEKEND }),
};

export type RepeatMode = "once" | "daily";

export type ItemsRulesConfig = {
  recurrenceMode?: RecurrenceMode;
  sortBy?: SortBy;
  drag?: boolean;
  readonly?: boolean;
  showCompleted?: boolean;
  defaultDeadlineOffsetDays?: number | null;
};

export type NotificationsRulesConfig = {
  medium?: NotificationMedium[];
  webhooks?: number[];
  reminderButtons?: QuickRemindChoice[];
  notifyAt?: string;
  defaultReminders?: number[];
  repeat?: RepeatMode;
  quietHours?: { from: string; to: string } | null;
};

export const TEMPLATE_ICONS: Record<string, IconName> = {
  Blank: "square",
  Subscriptions: "credit-card",
  Reminders: "bell",
  Todo: "list",
  Work: "briefcase",
  Birthdays: "calendar",
  "CI/CD Monitor": "chart",
};

export type ItemStatus = string;

export const DEFAULT_BUCKET_STATUSES: StatusDef[] = [
  { name: ITEM_STATUS.active, color: "#22c55e", isDefault: true },
  { name: ITEM_STATUS.completed, color: "#3b82f6" },
];

export const ITEM_HIGHLIGHT_MS = 3000;
export const JUST_ADDED_MS = 4000;
export const ROW_HOLD_MS = 350;
export const TICK_SAVE_FAILED = "couldn't save that, try again";
// scale keyframes: the round box dips and overshoots, the pixel fill grows past its size
export const TICK_POP: { box: number[]; fill: number[]; duration: number } = {
  box: [1, 0.8, 1.2, 1],
  fill: [0, 1.3, 1],
  duration: 0.3,
};
export const ROW_HOLD_SLOP_PX = 6;
export const ROW_LIFT_SCALE = 1.06;
export const ROW_LIFT_VIBRATE_MS = 15;
export const ROW_DROP_SPRING = { bounceStiffness: 1400, bounceDamping: 75 } as const;
export const ROW_SLIDE = { duration: 0.12, ease: "easeOut" } as const;
export const MENU_GAP = 6;
export const SCREEN_MARGIN = 8;
export const UNDO_DELETE_MS = 6000;
export const UNDO_TICK_MS = 5000;
export const LONG_PRESS_MS = 500;
export const LONG_PRESS_SLOP = 8;

export const BUCKET_PALETTE = ["var(--p1)", "var(--p2)", "var(--p3)", "var(--p4)", "var(--p5)"];

export const SORT_OPTIONS: { value: SortBy; label: string }[] = [
  { value: "deadline", label: "deadline" },
  { value: "created_at", label: "created" },
  { value: "manual", label: "manual" },
];

export const MEDIUM_OPTIONS: { value: NotificationMedium; label: string }[] = [
  { value: "email", label: "email" },
  { value: "push", label: "push" },
  { value: "telegram", label: "telegram" },
  { value: "ntfy", label: "ntfy" },
];

export const REPEAT_OPTIONS: { value: RepeatMode; label: string }[] = [
  { value: "once", label: "no" },
  { value: "daily", label: "every day" },
];

export type TelegramDeadlinePreset =
  "today" | "tomorrow" | "this_week" | "end_of_month" | "pick_date" | "no_deadline";

export type TelegramRecurringDefault = "none" | "daily" | "weekly" | "monthly" | "yearly";

export type TelegramBotConfig = {
  alias: string | null;
  deadlinePresets: TelegramDeadlinePreset[];
  showRecurring: boolean;
  defaultRecurring: TelegramRecurringDefault;
  timeSlots: string[];
};

export const DEFAULT_TELEGRAM_BOT_CONFIG: TelegramBotConfig = {
  alias: null,
  deadlinePresets: ["today", "tomorrow", "this_week", "no_deadline"],
  showRecurring: false,
  defaultRecurring: "none",
  timeSlots: ["09:00", "12:00", "15:00", "18:00", "21:00"],
};

export const TELEGRAM_TIME_SLOT_OPTIONS: { value: string; label: string }[] = Array.from(
  { length: 16 },
  (_, i) => {
    const h = i + 7;
    const value = `${String(h).padStart(2, "0")}:00`;
    const period = h < 12 ? "am" : "pm";
    const h12 = h > 12 ? h - 12 : h;
    return { value, label: `${h12}${period}` };
  }
);

export const TELEGRAM_DEADLINE_PRESETS: { value: TelegramDeadlinePreset; label: string }[] = [
  { value: "today", label: "today" },
  { value: "tomorrow", label: "tomorrow" },
  { value: "this_week", label: "this week" },
  { value: "end_of_month", label: "end of month" },
  { value: "pick_date", label: "pick date" },
  { value: "no_deadline", label: "no deadline" },
];

export const TELEGRAM_RECURRING_OPTIONS: { value: TelegramRecurringDefault; label: string }[] = [
  { value: "none", label: "none" },
  { value: "daily", label: "daily" },
  { value: "weekly", label: "weekly" },
  { value: "monthly", label: "monthly" },
  { value: "yearly", label: "yearly" },
];

export const CURRENCY_OPTIONS = CURRENCIES.map((sign) => ({ value: sign, label: sign }));

export const FIELD_LABEL = "text-muted-foreground font-ui text-xs";
export const FIELD_INPUT =
  "border-b border-border w-full bg-transparent py-1.5 font-ui text-xs outline-none placeholder:text-muted-foreground/50 focus:border-foreground disabled:opacity-50";

export const RECURRENCE_MODE_OPTIONS: { value: RecurrenceMode; label: string; hint: string }[] = [
  {
    value: "wait",
    label: "wait for me",
    hint: "the next one appears when you complete this one — for bills and to-dos you still owe",
  },
  {
    value: "moveOn",
    label: "move on if missed",
    hint: "when the next date arrives, an unfinished one is marked missed — for habits",
  },
  {
    value: "afterCompletion",
    label: "after completion",
    hint: "the next date counts from when you complete it — e.g. water plants 3 days after",
  },
];

export const HINTS_DEBOUNCE_MS = 300;

export const LOCKED_CONTROLS = [
  "opacity-60",
  "[&_*]:cursor-not-allowed",
  "[&_:disabled]:opacity-100!",
  "[&_button[aria-pressed=false]]:text-muted-foreground!",
  "[&_button[aria-pressed=false]]:shadow-none!",
  "[&_button[aria-pressed=false]]:border-border!",
  "[&_[data-variant]]:hidden",
  "[&_[data-remove]]:hidden",
].join(" ");

// One shared empty list, so a hook returning "nobody yet" keeps the same reference between renders
export const NO_MEMBERS: BucketMember[] = [];

// People an item menu offers as one-tap chips; more than this shows one fewer plus "+n more"
export const ASSIGN_CHIPS_MAX = 4;
export const ASSIGNEE_STACK_MAX = 3;

// A bucket or today fading in and out on a switch; "visible" is how the shell knows one is coming in
export const VIEW_FADE = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0 },
  gone: { opacity: 0, y: -6 },
} as const;

export const ITEM_DETAIL_PANELS = ["repeat", "reminders", "urgent", "assignee", "status"] as const;
export type ItemDetailPanel = (typeof ITEM_DETAIL_PANELS)[number];
export type DetailPanelId = ItemDetailPanel | `field:${string}`;
export const AUTO_CLOSE_FIELD_TYPES: readonly string[] = ["boolean", "select", "date"];
export const OUTSIDE_TAP_CLICK_MS = 1000;
export const DETAIL_EDITOR = "flex flex-col gap-3";
export const EDITOR_CHROME_SELECTOR = "[data-editor-chrome]";
export const DETAIL_STRIP_HEIGHT_PX = 56;
export const HASH_LIST_ROW_PX = 28;
// The list's max-h-64, and about one row, used to tell whether it fits below the title
export const HASH_LIST_MAX_PX = 256;
export const DETAIL_EDITOR_FOCUSABLE =
  '[data-detail-editor] :is(input, textarea, select, button, [tabindex="0"])';
export type OpenFocus = "title" | "notes";
export const ITEM_LIST_SELECTOR = "[data-item-list]";
export const INLINE_EDIT_SECONDS = 0.15;
export const NEEDS_DATE = "pick a date first";
export const UNSET_DETAIL: Partial<Record<DetailPanelId, string>> = {
  repeat: "never",
  reminders: "only when due",
  assignee: "everyone",
};
export const PANEL_ROWS =
  "bg-foreground/6 rounded-panel divide-foreground/10 mb-3 flex flex-col divide-y px-3.5";
export const PANEL_ROW =
  "font-ui focus-visible:outline-ring flex min-h-12 w-full items-center gap-2.5 text-left text-sm";

// A message where the items would be, as tall as two rows of squares on paper
export const EMPTY =
  "paper:paper-sheet paper:py-(--paper-half) paper:leading-(--paper-cell) px-4 py-6 text-center";

// Each one smaller and half behind the one before it
export const PILE_DOTS = ["z-2 size-4.5", "z-1 -ml-2.5 size-3.5", "-ml-1.5 size-2.5"] as const;
