import { groupForToday } from "@heycapy/core/items/today";
import type { OpenItem } from "@/lib/items/open-items";

export type Count = { open: number; late: number };
export type BucketCounts = { today: Count; buckets: ReadonlyMap<number, Count> };

type Dated = Pick<OpenItem, "deadline" | "deadlineTimezone">;

const sizeOf = (list: Dated[], label: string, now: Date) =>
  groupForToday(list, now).find((group) => group.label === label)?.items.length ?? 0;

// Late means what it means in today's list, so a count matches the rows it stands for
export function countOpen(list: Dated[], now = new Date()): Count {
  return { open: list.length, late: sizeOf(list, "overdue", now) };
}

export function countBuckets(list: OpenItem[], now = new Date()): BucketCounts {
  const byBucket = new Map<number, OpenItem[]>();
  for (const item of list) {
    byBucket.set(item.bucketId, [...(byBucket.get(item.bucketId) ?? []), item]);
  }
  const late = sizeOf(list, "overdue", now);
  return {
    today: { open: late + sizeOf(list, "today", now), late },
    buckets: new Map([...byBucket].map(([id, items]) => [id, countOpen(items, now)])),
  };
}
