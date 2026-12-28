import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { buckets } from "@/lib/db/schema";
import { refreshBucketReminders } from "@/lib/reminders/refresh";

type Hidden = Partial<Pick<typeof buckets.$inferInsert, "archivedAt" | "deletedAt">>;

// Archives a bucket, moves it to the trash, or with null brings it back. False when it isn't theirs
export function setBucketHidden(userId: number, bucketId: number, hidden: Hidden): boolean {
  const { changes } = db
    .update(buckets)
    .set(hidden)
    .where(and(eq(buckets.id, bucketId), eq(buckets.userId, userId)))
    .run();
  if (changes === 0) return false;
  refreshBucketReminders(db, bucketId);
  return true;
}
