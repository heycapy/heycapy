import type { BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import type { Channel, FieldType } from "@heycapy/core/rules/schemas";
import type { IconName } from "@/components/icons";

export const BUCKET_PAGES = ["items", "fields", "reminders", "people", "advanced"] as const;
export type BucketPage = (typeof BUCKET_PAGES)[number];
// Opened from the advanced page
export const ADVANCED_PAGES = ["where reminders go", "add items from other apps"] as const;
export type AdvancedPageName = (typeof ADVANCED_PAGES)[number];
export const PAGE_ICONS: Record<BucketPage, IconName> = {
  items: "list",
  fields: "field",
  reminders: "bell",
  people: "user-plus",
  advanced: "more",
};

export const SAME_AS_TWEAKS = "as set in tweaks";
export const BUCKET_NAME_MAX_LENGTH = 100;

type Names<Key extends "sortBy" | "recurrenceMode"> = Record<
  NonNullable<BucketSettingsPatch[Key]>,
  string
>;

export const SORT_NAMES: Names<"sortBy"> = {
  deadline: "due date",
  created_at: "date added",
  manual: "my own order",
};
export const RECURRENCE_NAMES: Names<"recurrenceMode"> = {
  wait: "wait until done",
  moveOn: "skip if missed",
  afterCompletion: "count from done",
};
export const RECURRENCE_NOTES: Names<"recurrenceMode"> = {
  wait: "a repeating item stays until you tick it. then the next one comes.",
  moveOn: "if you haven't ticked it by the next date, it's marked missed and the next one comes.",
  afterCompletion: "the next date is counted from the day you tick it.",
};
export const NOT_REMOVED = "that didn't work";
export const INVITE_NOTE = "an invite works for one person";
// The drawer grows with what is in it, a longer list than this scrolls
export const LIST_HEIGHT_PART = 0.5;

export const FIELD_NAME_MAX_LENGTH = 100;
export const FIELD_TYPE_NAMES: Record<FieldType, string> = {
  text: "text",
  textarea: "long text",
  number: "number",
  currency: "money",
  boolean: "yes or no",
  date: "date",
  datetime: "date and time",
  url: "link",
  select: "pick one",
  multiselect: "pick several",
};
export const NO_FIELDS =
  "items here have a title and a date. a field adds more, like an amount or a link.";
export const FIELD_NAME_TAKEN = "another field has this name";
export const NO_CHOICES_YET = "add at least one choice";

export const CHANNEL_NAMES: Record<Channel, string> = {
  telegram: "telegram",
  ntfy: "ntfy",
  email: "email",
  push: "web browser",
};
export const CHANNELS_NOTE = "where reminders for this bucket are sent, besides this phone.";
export const NO_CHANNELS =
  "nothing is set up yet. telegram, email and more are in tweaks, advanced.";
export const WEBHOOK_NOTE = "another app can add items here by sending them to its web address.";
export const ARRIVAL_NOTE = "you're told wherever this bucket's reminders are sent.";
export const KEY_NOTE = "the other app sends this key along, so only it can add items.";
export const KEY_MASK = "••••••••••••";
export const NEW_KEY = {
  title: "make a new key?",
  message: "the old key stops working, so the other app needs the new one.",
} as const;
