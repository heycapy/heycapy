import type { ItemId } from "@/types/ids";
import { and, asc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import type { DbHandle } from "@/lib/db/handle";
import { bucketMembers, buckets, items, userSettings } from "@/lib/db/schema";
import { BUCKET_SORT } from "@/constants";
import { inLiveBucket } from "@/lib/buckets/live";

type Bucket = typeof buckets.$inferSelect;
type Item = typeof items.$inferSelect;

// myChannels: the viewer's own channels for the bucket, as stored
export type ViewerBucket = Bucket & { isOwner: boolean; myChannels: string; colorIndex: number };

export function byColorOrder(a: Bucket, b: Bucket): number {
  return a.sortOrder - b.sortOrder || a.createdAt.getTime() - b.createdAt.getTime() || a.id - b.id;
}

// Every bucket the user can use, owned or joined
export function memberBucketIds(userId: number) {
  return db
    .select({ id: bucketMembers.bucketId })
    .from(bucketMembers)
    .where(eq(bucketMembers.userId, userId));
}

export function isBucketMember(h: DbHandle, userId: number, bucketId: number): boolean {
  const row = h.query.bucketMembers
    .findFirst({
      columns: { id: true },
      where: and(eq(bucketMembers.bucketId, bucketId), eq(bucketMembers.userId, userId)),
    })
    .sync();
  return row !== undefined;
}

export function ownedBucketIds(userId: number) {
  return db.select({ id: buckets.id }).from(buckets).where(eq(buckets.userId, userId));
}

// The rows still hold what only the owner may see, so they stay on the server
export function findAccessibleBucket(
  h: DbHandle,
  userId: number,
  bucketId: number
): Bucket | undefined {
  return h.query.buckets
    .findFirst({
      where: and(eq(buckets.id, bucketId), inArray(buckets.id, memberBucketIds(userId))),
    })
    .sync();
}

export function findAccessibleItem(h: DbHandle, userId: number, itemId: ItemId): Item | undefined {
  return h.query.items
    .findFirst({
      where: and(
        eq(items.id, itemId),
        inArray(items.bucketId, memberBucketIds(userId)),
        isNull(items.deletedAt)
      ),
    })
    .sync();
}

export function findTrashedItem(h: DbHandle, userId: number, itemId: ItemId): Item | undefined {
  return h.query.items
    .findFirst({
      where: and(
        eq(items.id, itemId),
        inArray(items.bucketId, memberBucketIds(userId)),
        isNotNull(items.deletedAt)
      ),
    })
    .sync();
}

// Rows go to the browser as they are, so what only the owner may see is blanked for members
export function withoutOwnerSecrets(bucket: Bucket, viewerId: number): Bucket {
  if (bucket.userId === viewerId) return bucket;
  return {
    ...bucket,
    webhookKey: null,
    mcpIntegration: null,
    mcpConfig: null,
    telegramConfig: null,
  };
}

type ListedBucket = { bucket: Bucket; memberSince: Date };

const BUCKET_SORTERS = {
  [BUCKET_SORT.alpha]: (a: ListedBucket, b: ListedBucket) =>
    a.bucket.name.localeCompare(b.bucket.name, undefined, { sensitivity: "base" }) ||
    a.bucket.id - b.bucket.id,
  [BUCKET_SORT.oldest]: (a: ListedBucket, b: ListedBucket) =>
    a.memberSince.getTime() - b.memberSince.getTime() || a.bucket.id - b.bucket.id,
};

export async function listLiveBuckets(userId: number): Promise<ViewerBucket[]> {
  const [rows, settings] = await Promise.all([
    db
      .select({
        bucket: buckets,
        myChannels: bucketMembers.channels,
        memberSince: bucketMembers.createdAt,
      })
      .from(buckets)
      .innerJoin(
        bucketMembers,
        and(eq(bucketMembers.bucketId, buckets.id), eq(bucketMembers.userId, userId))
      )
      .where(inLiveBucket)
      .orderBy(
        sql`${bucketMembers.sortOrder} is null`,
        asc(bucketMembers.sortOrder),
        asc(buckets.sortOrder),
        asc(buckets.createdAt)
      ),
    db.query.userSettings.findFirst({
      where: eq(userSettings.userId, userId),
      columns: { bucketSort: true },
    }),
  ]);
  const colorOrder = rows.map((r) => r.bucket).sort(byColorOrder);
  const sorter =
    settings && settings.bucketSort !== BUCKET_SORT.custom
      ? BUCKET_SORTERS[settings.bucketSort]
      : null;
  const shown = sorter ? [...rows].sort(sorter) : rows;
  return shown.map(({ bucket, myChannels }) => ({
    ...withoutOwnerSecrets(bucket, userId),
    isOwner: bucket.userId === userId,
    myChannels,
    colorIndex: colorOrder.indexOf(bucket),
  }));
}
