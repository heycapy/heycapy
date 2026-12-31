import { listBuckets } from "@heycapy/core/buckets/list";
import type { SyncedItem } from "@heycapy/core/items/list";
import { deadlineValue, itemDeadline } from "@heycapy/core/time/editor";
import { canChange, isOpen, itemsOf, sortOf } from "@/buckets/items";
import type { Snapshot } from "@/sync/snapshot";
import type { Theme } from "@/theme/themes";

const palette = ({ colors, bucketColors }: Theme) => ({
  background: colors.background,
  text: colors.foreground,
  soft: colors.mutedForeground,
  accent: colors.primary,
  late: colors.destructive,
  today: colors.today,
  soon: colors.soon,
  buckets: bucketColors,
});

function due({ deadline, deadlineTimezone }: SyncedItem) {
  if (!deadline) return {};
  const { at, allDay } = itemDeadline(deadline, deadlineTimezone);
  return allDay ? { day: deadlineValue(deadline, deadlineTimezone) } : { at: at.getTime() };
}

// All the home screen widget needs, read by Lists.swift. Nothing in it depends on the time, as the
// widget is also drawn while the app is closed
export function widgetLists(
  snapshot: Snapshot,
  userId: number,
  { dark, light }: { dark: Theme; light: Theme }
) {
  const buckets = listBuckets(snapshot.records, userId);
  return {
    dark: palette(dark),
    light: palette(light),
    buckets: buckets.map((bucket) => ({
      id: bucket.id,
      name: bucket.icon ? `${bucket.icon} ${bucket.name}` : bucket.name,
      color: bucket.colorIndex,
      sort: sortOf(bucket),
      canAdd: canChange(bucket),
    })),
    items: buckets.flatMap((bucket) =>
      itemsOf(snapshot, bucket, userId, "manual")
        .filter(isOpen)
        .map((item) => ({
          id: item.id,
          title: item.title,
          bucket: bucket.id,
          added: item.createdAt.getTime(),
          ...due(item),
        }))
    ),
  };
}
