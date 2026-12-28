import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { FROM_TWEAKS, type BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import {
  parseItemsRules,
  parseNotificationRules,
  parseOverdueRules,
} from "@heycapy/core/rules/parse";
import type { MenuChoice } from "@/components/Menu";
import { SAME_AS_TWEAKS } from "./constants";

type Settings = Required<Omit<BucketSettingsPatch, "name">>;

// What the bucket has, with what is changed here on top. A bucket keeps a copy of the values it
// takes from tweaks, `own` is that copy
export function bucketValues(bucket: SyncedBucket, changed: BucketSettingsPatch) {
  const { sortBy = "manual", showCompleted, recurrenceMode } = parseItemsRules(bucket.itemsRules);
  const { followsTweaks, defaultReminders, repeat } = parseNotificationRules(
    bucket.notificationsRules
  );
  const own = {
    defaultReminders,
    repeat,
    overdue: parseOverdueRules(bucket.fieldSchema).notifyWhenOverdue,
  };
  const settings: Settings = {
    sortBy,
    showCompleted: showCompleted ?? true,
    recurrenceMode: recurrenceMode ?? "wait",
    defaultReminders: followsTweaks.includes("defaultReminders") ? FROM_TWEAKS : defaultReminders,
    repeat: followsTweaks.includes("repeat") ? FROM_TWEAKS : repeat,
    overdue: followsTweaks.includes("overdue") ? FROM_TWEAKS : own.overdue,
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

export function namedChoices<Value extends string>(
  names: Record<Value, string>,
  picked: string,
  onPick: (value: Value) => void
): MenuChoice[] {
  return (Object.keys(names) as Value[]).map((value) => ({
    label: names[value],
    picked: value === picked,
    onPick: () => onPick(value),
  }));
}
