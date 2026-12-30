import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { FROM_TWEAKS, type BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { ALL_DAY_REMINDER_CLOCK } from "@heycapy/core/reminders/constants";
import {
  parseFields,
  parseItemsRules,
  parseNotificationRules,
  parseNotifyOnArrival,
  parseOverdueRules,
} from "@heycapy/core/rules/parse";
import type { MenuChoice } from "@/components/Menu";
import { SAME_AS_TWEAKS } from "./constants";

type Settings = Required<Omit<BucketSettingsPatch, "name">>;

// What the bucket has, with what is changed here on top. A bucket keeps a copy of the values it
// takes from tweaks, `own` is that copy
export function bucketValues(bucket: SyncedBucket, changed: BucketSettingsPatch) {
  const { sortBy = "manual", showCompleted, recurrenceMode } = parseItemsRules(bucket.itemsRules);
  const { followsTweaks, defaultReminders, notifyAt, repeat } = parseNotificationRules(
    bucket.notificationsRules
  );
  const own = {
    defaultReminders,
    notifyAt: notifyAt || ALL_DAY_REMINDER_CLOCK,
    repeat,
    overdue: parseOverdueRules(bucket.fieldSchema).notifyWhenOverdue,
  };
  const settings: Settings = {
    sortBy,
    showCompleted: showCompleted ?? true,
    recurrenceMode: recurrenceMode ?? "wait",
    defaultReminders: followsTweaks.includes("defaultReminders") ? FROM_TWEAKS : defaultReminders,
    notifyAt: followsTweaks.includes("notifyAt") ? FROM_TWEAKS : own.notifyAt,
    repeat: followsTweaks.includes("repeat") ? FROM_TWEAKS : repeat,
    overdue: followsTweaks.includes("overdue") ? FROM_TWEAKS : own.overdue,
    notifyOnArrival: parseNotifyOnArrival(bucket.fieldSchema),
    fields: parseFields(bucket.fieldSchema),
    ...changed,
  };
  return { settings, own };
}

export type BucketValues = ReturnType<typeof bucketValues>;

export const tweaksChoice = (picked: boolean, onPick: () => void): MenuChoice => ({
  label: SAME_AS_TWEAKS,
  picked,
  onPick,
});
