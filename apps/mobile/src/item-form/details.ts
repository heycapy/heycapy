import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { dateShortcuts } from "@heycapy/core/items/edit-draft";
import { describeRepeat } from "@heycapy/core/items/repeat-label";
import { parseFields, parseNotificationRules } from "@heycapy/core/rules/parse";
import { deadlineDate } from "@heycapy/core/time/editor";
import type { IconName } from "@/components/icons";
import { filledIn, type Draft } from "./draft";
import { assignedIds, type Person } from "./people";
import { remindsYou, reminderTimeText, type ReminderTimes } from "./reminder-times";
import { dayText, timeText, type When } from "./when";

export type DetailId = "due" | "repeat" | "reminders" | "for" | "more";

// `set`: differs from what a new item in this bucket has
export type Detail = {
  id: DetailId;
  icon: IconName;
  name: string;
  value: string;
  // For where there is only one line
  short?: string;
  set: boolean;
};

export const remindersOf = (bucket: SyncedBucket, draft: Draft): number[] =>
  draft.reminders ?? parseNotificationRules(bucket.notificationsRules).defaultReminders;

// Without a date there is nothing to remind about
export function detailIds(bucket: SyncedBucket, draft: Draft, people: Person[]): DetailId[] {
  return [
    "due",
    "repeat",
    ...(draft.due ? (["reminders"] as const) : []),
    ...(people.length > 1 ? (["for"] as const) : []),
    ...(parseFields(bucket.fieldSchema).length > 0 ? (["more"] as const) : []),
  ];
}

// "tomorrow 5:00 pm"
export function dueText(due: When, zone: string, now: Date): string {
  const day = deadlineDate(due, zone);
  const near = dateShortcuts(now, zone).find((shortcut) => shortcut.value === day);
  const text = near?.label ?? dayText(due, zone);
  return due.includes("T") ? `${text} ${timeText(due, zone)}` : text;
}

export function detailsOf(
  bucket: SyncedBucket,
  draft: Draft,
  people: Person[],
  zone: string,
  now: Date,
  timeOf: ReminderTimes
): Detail[] {
  const due = draft.due ? dueText(draft.due, zone, now) : undefined;
  const names = assignedIds(people, draft.assigned).flatMap(
    (id) => people.find((p) => p.userId === id)?.name ?? []
  );
  const reminders = remindersOf(bucket, draft);
  const times = reminders.flatMap((mins) => {
    const time = timeOf(mins);
    return time ? [reminderTimeText(time)] : [];
  });
  const details: Record<DetailId, Omit<Detail, "id">> = {
    due: { icon: "calendar", name: "due", value: due ?? "no date", set: due !== undefined },
    repeat: {
      icon: "repeat",
      name: "repeat",
      value: draft.recurring ? describeRepeat(draft.recurring) : "never",
      set: draft.recurring !== null,
    },
    reminders: {
      icon: "bell",
      name: remindsYou(people, draft.assigned) ? "remind me" : "remind them",
      value: times.join("\n") || "never",
      short: times.length > 1 ? `${times.length} times` : undefined,
      set: draft.reminders !== null,
    },
    for: {
      icon: "user-plus",
      name: "for",
      value: draft.assigned === null ? "everyone" : names.join(", ") || "no one",
      set: draft.assigned !== null,
    },
    more: {
      icon: "more",
      name: "more details",
      value: "",
      set: Object.keys(filledIn(draft.properties)).length > 0,
    },
  };
  return detailIds(bucket, draft, people).map((id) => ({ id, ...details[id] }));
}
