import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { listBucketItems, type SyncedItem } from "@heycapy/core/items/list";
import { parseItemsRules } from "@heycapy/core/rules/parse";
import { browserTimezone } from "@heycapy/core/time/editor";
import type { Snapshot } from "@/sync/snapshot";

// A bucket's items in its own order, with this phone's unsent changes on top
export function itemsOf(snapshot: Snapshot, bucket: SyncedBucket, userId: number): SyncedItem[] {
  const { sortBy = "manual" } = parseItemsRules(bucket.itemsRules);
  return listBucketItems(snapshot.records, bucket.id, sortBy, {
    queue: snapshot.queue,
    userId,
    zone: browserTimezone(),
    now: snapshot.readAt,
  });
}
