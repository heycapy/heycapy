import type { StoredRecord } from "../sync/types";
import type { WireBucket } from "../sync/wire";

// colorIndex: which of a theme's bucket colours it has, the same for everyone who sees it
export type SyncedBucket = WireBucket & { colorIndex: number };

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const byAge = (a: WireBucket, b: WireBucket) =>
  a.sortOrder - b.sortOrder || compareText(a.createdAt, b.createdAt) || a.id - b.id;

// The buckets a person can use, in the order they arranged them; ones never arranged come last
export function listBuckets(records: StoredRecord[], userId: number): SyncedBucket[] {
  const live: WireBucket[] = [];
  const arranged = new Map<number, number>();
  for (const r of records) {
    if (r.entity === "bucket" && r.data.deletedAt === null && r.data.archivedAt === null) {
      live.push(r.data);
    }
    if (r.entity === "bucket_member" && r.data.userId === userId && r.data.sortOrder !== null) {
      arranged.set(r.data.bucketId, r.data.sortOrder);
    }
  }
  const place = (b: WireBucket) => arranged.get(b.id) ?? Number.MAX_SAFE_INTEGER;
  return live
    .sort(byAge)
    .map((bucket, colorIndex) => ({ ...bucket, colorIndex }))
    .sort((a, b) => place(a) - place(b));
}
