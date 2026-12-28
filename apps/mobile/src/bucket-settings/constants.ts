import type { BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import type { Channel, FieldType } from "@heycapy/core/rules/schemas";
import type { IconName } from "@/components/icons";

export const BUCKET_PAGES = ["items", "fields", "reminders", "people", "advanced"] as const;
export type BucketPage = (typeof BUCKET_PAGES)[number];
// Opened from the advanced page
export const ADVANCED_PAGES = ["channels", "items from other apps"] as const;
export type AdvancedPageName = (typeof ADVANCED_PAGES)[number];
export const PAGE_ICONS: Record<BucketPage, IconName> = {
  items: "list",
  fields: "field",
  reminders: "bell",
  people: "user-plus",
  advanced: "more",
};

export const SAME_AS_TWEAKS = "same as tweaks";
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
  wait: "wait for me",
  moveOn: "move on if missed",
  afterCompletion: "after i'm done",
};
export const NOT_REMOVED = "that didn't work";
export const INVITE_NOTE = "each invite lets one person in";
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
  push: "browser push",
};
export const CHANNELS_NOTE = "where your reminders for this bucket go, besides the phone.";
export const NO_CHANNELS =
  "nothing is set up yet. telegram, email and more are in tweaks, advanced.";
export const WEBHOOK_NOTE = "another app can add items here by sending them to its web address.";
export const ARRIVAL_NOTE = "goes to this bucket's channels.";
export const KEY_NOTE = "the other app sends this key along, so only it can add items.";
export const KEY_MASK = "••••••••••••";
export const NEW_KEY = {
  title: "make a new key?",
  message: "the old key stops working, so the other app needs the new one.",
} as const;
