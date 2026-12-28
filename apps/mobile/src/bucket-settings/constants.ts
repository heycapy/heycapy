import type { BucketSettingsPatch, FROM_TWEAKS } from "@heycapy/core/buckets/settings";
import type { IconName } from "@/components/icons";

export const BUCKET_PAGES = ["items", "reminders", "people"] as const;
export type BucketPage = (typeof BUCKET_PAGES)[number];
export const PAGE_ICONS: Record<BucketPage, IconName> = {
  items: "list",
  reminders: "bell",
  people: "user-plus",
};

export const SAME_AS_TWEAKS = "same as tweaks";
export const BUCKET_NAME_MAX_LENGTH = 100;

type Names<Key extends "sortBy" | "recurrenceMode" | "repeat"> = Record<
  Exclude<NonNullable<BucketSettingsPatch[Key]>, typeof FROM_TWEAKS>,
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
export const REPEAT_NAMES: Names<"repeat"> = { once: "no", daily: "every day" };
export const NOT_REMOVED = "that didn't work";
export const INVITE_NOTE = "each invite lets one person in";
// The drawer grows with what is in it, a longer list than this scrolls
export const PEOPLE_HEIGHT_PART = 0.5;
