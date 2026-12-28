import { and, eq, isNull } from "drizzle-orm";
import { decryptValue, encryptValue, generateWebhookKey } from "@/lib/crypto";
import { db } from "@/lib/db";
import { buckets } from "@/lib/db/schema";
import type { ActionResult } from "@/types/result";

const NOT_FOUND = { ok: false, error: "Bucket not found" } as const;

const owned = (userId: number, bucketId: number) =>
  and(eq(buckets.id, bucketId), eq(buckets.userId, userId), isNull(buckets.deletedAt));

// null until one is made
export async function getWebhookKey(
  userId: number,
  bucketId: number
): Promise<ActionResult<{ key: string | null }>> {
  const bucket = await db.query.buckets.findFirst({
    columns: { webhookKey: true },
    where: owned(userId, bucketId),
  });
  if (!bucket) return NOT_FOUND;
  return { ok: true, key: bucket.webhookKey ? decryptValue(bucket.webhookKey) : null };
}

export async function newWebhookKey(
  userId: number,
  bucketId: number
): Promise<ActionResult<{ key: string }>> {
  const key = generateWebhookKey();
  const { changes } = await db
    .update(buckets)
    .set({ webhookKey: encryptValue(key), updatedAt: new Date() })
    .where(owned(userId, bucketId));
  return changes > 0 ? { ok: true, key } : NOT_FOUND;
}
