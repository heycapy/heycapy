import type { IconName } from "@/components/ui/icons";
import type { FieldDef, RecurrenceMode } from "@heycapy/core/rules/schemas";
import type { SortBy } from "../constants";

export const BUCKET_PAGES = ["items", "fields", "reminders", "people", "advanced"] as const;
export const OWNER_ADVANCED_PAGES = [
  "where reminders go",
  "telegram buttons",
  "add items from other apps",
] as const;
export type BucketPage = (typeof BUCKET_PAGES)[number] | (typeof OWNER_ADVANCED_PAGES)[number];

export const PAGE_ICONS: Record<(typeof BUCKET_PAGES)[number], IconName> = {
  items: "list",
  fields: "sliders",
  reminders: "bell",
  people: "user-plus",
  advanced: "more",
};

export const SAME_AS_TWEAKS = "as set in tweaks";

export const SORT_NAMES: Record<SortBy, string> = {
  deadline: "due date",
  created_at: "date added",
  manual: "my own order",
};

export const RECURRENCE_NAMES: Record<RecurrenceMode, string> = {
  wait: "wait until done",
  moveOn: "skip if missed",
  afterCompletion: "count from done",
};

export const RECURRENCE_NOTES: Record<RecurrenceMode, string> = {
  wait: "a repeating item stays until you tick it. then the next one comes.",
  moveOn: "if you haven't ticked it by the next date, it's marked missed and the next one comes.",
  afterCompletion: "the next date is counted from the day you tick it.",
};

export const NEW_ITEM_DUE_CHOICES = ["", "1 day", "1 week", "2 weeks"] as const;

export const FIRST_ALERT_MINS = [15, 30, 60, 120, 240, 1440] as const;
export const OVERDUE_REPEAT_HOURS = [undefined, 0.25, 0.5, 1, 2, 4, 8] as const;

export const BLANK_FIELD: FieldDef = { key: "", label: "", type: "text", showInRow: true };
