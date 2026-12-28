import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { listBucketItems, type SyncedItem } from "@heycapy/core/items/list";
import { isClosedStatus } from "@heycapy/core/items/status";
import { groupForToday } from "@heycapy/core/items/today";
import { parseItemsRules } from "@heycapy/core/rules/parse";
import type { NewMutation } from "@heycapy/core/sync/types";
import { browserTimezone } from "@heycapy/core/time/editor";
import type { Snapshot } from "@/sync/snapshot";

export type ListedItem = { item: SyncedItem; bucket: SyncedBucket };

export const isOpen = (item: SyncedItem) => !isClosedStatus(item.status);

export const canChange = (bucket: SyncedBucket) => !parseItemsRules(bucket.itemsRules).readonly;

export const sortOf = (bucket: SyncedBucket) =>
  parseItemsRules(bucket.itemsRules).sortBy ?? "manual";

// A bucket's items in the order it is sorted by, with this phone's unsent changes on top
export function itemsOf(
  snapshot: Snapshot,
  bucket: SyncedBucket,
  userId: number,
  sortBy = sortOf(bucket)
): SyncedItem[] {
  return listBucketItems(snapshot.records, bucket.id, sortBy, {
    queue: snapshot.queue,
    userId,
    zone: browserTimezone(),
    now: snapshot.readAt,
  });
}

// As if the change was already waiting to be sent
export const withChange = (snapshot: Snapshot, mutation: NewMutation): Snapshot => ({
  ...snapshot,
  queue: [...snapshot.queue, { seq: Number.MAX_SAFE_INTEGER, sent: false, mutation }],
});

// The open items of every bucket, the soonest first and those without a date last
export function openItems(
  snapshot: Snapshot,
  buckets: SyncedBucket[],
  userId: number
): ListedItem[] {
  const due = ({ item }: ListedItem) => item.deadline?.getTime() ?? Number.MAX_SAFE_INTEGER;
  return buckets
    .flatMap((bucket) =>
      itemsOf(snapshot, bucket, userId)
        .filter(isOpen)
        .map((item) => ({ item, bucket }))
    )
    .sort((a, b) => due(a) - due(b) || (a.item.id < b.item.id ? -1 : 1));
}

export function matching(items: ListedItem[], query: string): ListedItem[] {
  const term = query.trim().toLowerCase();
  if (!term) return [];
  return items.filter(({ item }) => item.title.toLowerCase().includes(term));
}

// What is late or due today in every bucket, the soonest first
export function todayItems(
  snapshot: Snapshot,
  buckets: SyncedBucket[],
  userId: number
): ListedItem[] {
  const byId = new Map(buckets.map((bucket) => [bucket.id, bucket]));
  const open = openItems(snapshot, buckets, userId).map(({ item }) => item);
  return groupForToday(open, snapshot.readAt)
    .flatMap((section) => section.items)
    .flatMap((item) => {
      const bucket = byId.get(item.bucketId);
      return bucket ? [{ item, bucket }] : [];
    });
}

export function countItems(items: SyncedItem[], now: Date): { open: number; late: number } {
  const open = items.filter(isOpen);
  const late = groupForToday(open, now).find((section) => section.label === "overdue");
  return { open: open.length, late: late?.items.length ?? 0 };
}
