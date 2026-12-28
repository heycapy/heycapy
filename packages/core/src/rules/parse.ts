import {
  BucketSchema,
  ItemsRules,
  MemberChannels,
  NotificationRules,
  type FieldDef,
} from "./schemas";
import { QUICK_REMIND_VALUES, type QuickRemindChoice } from "../reminders/constants";

function parseJson(raw: string | null | undefined): Record<string, unknown> {
  try {
    const value: unknown = raw ? JSON.parse(raw) : {};
    return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function parseNotificationRules(raw: string | null | undefined): NotificationRules {
  const parsed = NotificationRules.safeParse(parseJson(raw));
  return parsed.success ? parsed.data : NotificationRules.parse({});
}

export function memberChannels(raw: string | null | undefined): MemberChannels {
  const parsed = MemberChannels.safeParse(parseJson(raw));
  return parsed.success ? parsed.data : MemberChannels.parse({});
}

export function bucketReminderButtons(raw: string | null | undefined): QuickRemindChoice[] {
  const picked = parseNotificationRules(raw).reminderButtons;
  return QUICK_REMIND_VALUES.filter((v) => picked.includes(v));
}

export function parseItemsRules(raw: string | null | undefined): Partial<ItemsRules> {
  const json = parseJson(raw);
  const set = {
    ...json,
    ...(json.sort_by !== undefined && { sortBy: json.sortBy ?? json.sort_by }),
  };
  const parsed = ItemsRules.safeParse(set);
  if (!parsed.success) return {};
  return Object.fromEntries(
    Object.entries(parsed.data).filter(([key]) => key in set)
  ) as Partial<ItemsRules>;
}

export function parseFields(fieldSchema: unknown): FieldDef[] {
  try {
    if (!fieldSchema) return [];
    const raw = fieldSchema as string;
    return BucketSchema.parse(typeof raw === "string" ? JSON.parse(raw) : raw).fields;
  } catch {
    return [];
  }
}

// Kept along with the fields too
export function parseNotifyOnArrival(raw: unknown): boolean {
  try {
    const parsed = typeof raw === "string" ? (JSON.parse(raw) as unknown) : raw;
    return (parsed as BucketSchema | null | undefined)?.notifyOnArrival === true;
  } catch {
    return false;
  }
}

// A bucket keeps when to alert about overdue items along with its fields
export function parseOverdueRules(raw: unknown): {
  notifyWhenOverdue: boolean;
  overdueRepeatHours?: number;
  overdueFirstAlertMins?: number;
} {
  try {
    const parsed = typeof raw === "string" ? (JSON.parse(raw) as unknown) : raw;
    const obj = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
    return {
      notifyWhenOverdue: obj.notifyWhenOverdue === true,
      overdueRepeatHours:
        typeof obj.overdueRepeatHours === "number" ? obj.overdueRepeatHours : undefined,
      overdueFirstAlertMins:
        typeof obj.overdueFirstAlertMins === "number" ? obj.overdueFirstAlertMins : undefined,
    };
  } catch {
    return { notifyWhenOverdue: false };
  }
}
