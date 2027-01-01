import { daysToDisplayStr } from "@heycapy/core/time/duration";
import {
  DEFAULT_TELEGRAM_BOT_CONFIG,
  type RepeatMode,
  type SortBy,
  type TelegramBotConfig,
} from "./constants";
import type { buckets } from "@/lib/db/schema";
import {
  FOLLOWABLE_SETTINGS,
  type FieldDef,
  type FollowableSetting,
  type RecurrenceMode,
} from "@heycapy/core/rules/schemas";
import {
  DEFAULT_REMINDER_BUTTONS,
  type QuickRemindChoice,
} from "@heycapy/core/reminders/constants";

type BucketRow = typeof buckets.$inferSelect;

type RawItemsRules = {
  recurrenceMode?: RecurrenceMode;
  sortBy?: string;
  sort_by?: string;
  drag?: boolean;
  readonly?: boolean;
  showCompleted?: boolean;
  show_completed?: boolean;
  defaultDeadlineOffsetDays?: number | null;
  default_deadline_offset?: string | null;
};

type RawNotifRules = {
  reminderButtons?: QuickRemindChoice[];
  notifyAt?: string;
  notify_at?: string;
  defaultReminders?: number[];
  repeat?: RepeatMode;
  followsTweaks?: string[];
};

export type BucketSettingsValues = {
  name: string;
  recurrenceMode: RecurrenceMode;
  sortBy: SortBy;
  drag: boolean;
  showCompleted: boolean;
  readonly: boolean;
  defaultDeadlineOffset: string;
  reminderButtons: QuickRemindChoice[];
  notifyAt: string;
  defaultReminders: number[];
  repeat: RepeatMode;
  notifyOnArrival: boolean;
  notifyWhenOverdue: boolean;
  overdueRepeatHours: number | undefined;
  overdueFirstAlertMins: number | undefined;
  followsTweaks: FollowableSetting[];
};

function parseJson<T>(json: string | null | undefined, fallback: T): T {
  if (!json) return fallback;
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

function parseFieldSchema(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = typeof raw === "string" ? (JSON.parse(raw) as unknown) : raw;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function savedFields(raw: unknown): FieldDef[] {
  const { fields } = parseFieldSchema(raw);
  return Array.isArray(fields) ? (fields as FieldDef[]) : [];
}

export function savedTelegramConfig(raw: string | null): TelegramBotConfig {
  const config = {
    ...DEFAULT_TELEGRAM_BOT_CONFIG,
    ...parseJson<Partial<TelegramBotConfig>>(raw, {}),
  };
  // older buckets saved the times as plain hours
  const timeSlots = (config.timeSlots as (string | number)[]).map((s) =>
    typeof s === "number" ? `${String(s).padStart(2, "0")}:00` : s
  );
  return { ...config, timeSlots };
}

// Also accepts the legacy snake_case keys older buckets were saved with
export function parseBucketSettings(bucket: BucketRow): BucketSettingsValues {
  const ir = parseJson<RawItemsRules>(bucket.itemsRules, {});
  const nr = parseJson<RawNotifRules>(bucket.notificationsRules, {});
  const fs = parseFieldSchema(bucket.fieldSchema);

  return {
    name: bucket.name,
    recurrenceMode: ir.recurrenceMode ?? "wait",
    sortBy: ((ir.sortBy ?? ir.sort_by) as SortBy | undefined) ?? "created_at",
    drag: ir.drag ?? false,
    showCompleted: (ir.showCompleted ?? ir.show_completed) !== false,
    readonly: ir.readonly ?? false,
    defaultDeadlineOffset:
      ir.defaultDeadlineOffsetDays !== null && ir.defaultDeadlineOffsetDays !== undefined
        ? daysToDisplayStr(ir.defaultDeadlineOffsetDays)
        : (ir.default_deadline_offset ?? ""),
    reminderButtons: nr.reminderButtons ?? DEFAULT_REMINDER_BUTTONS,
    notifyAt: nr.notifyAt ?? nr.notify_at ?? "",
    defaultReminders: nr.defaultReminders ?? [0],
    repeat: nr.repeat ?? "once",
    notifyOnArrival: fs.notifyOnArrival === true,
    notifyWhenOverdue: fs.notifyWhenOverdue === true,
    overdueRepeatHours:
      typeof fs.overdueRepeatHours === "number" ? fs.overdueRepeatHours : undefined,
    overdueFirstAlertMins:
      typeof fs.overdueFirstAlertMins === "number" ? fs.overdueFirstAlertMins : undefined,
    followsTweaks: FOLLOWABLE_SETTINGS.filter((key) => nr.followsTweaks?.includes(key)),
  };
}

// Changes whenever anything the settings form starts from is saved
export function savedSettingsKey(bucket: BucketRow & { myChannels: string }): string {
  return JSON.stringify([
    bucket.name,
    bucket.itemsRules,
    bucket.notificationsRules,
    bucket.fieldSchema,
    bucket.telegramConfig,
    bucket.myChannels,
  ]);
}
