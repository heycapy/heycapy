import { and, eq } from "drizzle-orm";
import type { ActionResult } from "@/types/result";
import { db } from "@/lib/db";
import { findBucketByName } from "@/lib/db/buckets";
import { buckets } from "@/lib/db/schema";
import { setBucketHidden } from "./hide";

// Its name can have been taken while it was in the trash
export async function restoreBucket(
  userId: number,
  bucketId: number,
  cleared: { archivedAt?: null; deletedAt: null }
): Promise<ActionResult> {
  const bucket = db
    .select({ name: buckets.name })
    .from(buckets)
    .where(and(eq(buckets.id, bucketId), eq(buckets.userId, userId)))
    .get();
  if (!bucket) return { ok: false, error: "Bucket not found" };
  if (await findBucketByName(userId, bucket.name, bucketId)) {
    return {
      ok: false,
      error: `A bucket named "${bucket.name}" already exists. Rename it before restoring this one.`,
    };
  }
  return setBucketHidden(userId, bucketId, cleared)
    ? { ok: true }
    : { ok: false, error: "Bucket not found" };
}
