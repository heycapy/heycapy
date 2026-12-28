import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { BUCKET_ORDER_MAX, BUCKET_SORT } from "@/constants";
import { db } from "@/lib/db";
import { bucketMembers, userSettings } from "@/lib/db/schema";

export const BucketOrder = z.array(z.number().int().positive()).max(BUCKET_ORDER_MAX);

// Arranging means the person now wants their own order, starting from the one they saw
export function orderBuckets(userId: number, orderedIds: z.infer<typeof BucketOrder>): void {
  db.transaction((tx) => {
    tx.update(userSettings)
      .set({ bucketSort: BUCKET_SORT.custom })
      .where(eq(userSettings.userId, userId))
      .run();
    orderedIds.forEach((bucketId, i) =>
      tx
        .update(bucketMembers)
        .set({ sortOrder: i })
        .where(and(eq(bucketMembers.bucketId, bucketId), eq(bucketMembers.userId, userId)))
        .run()
    );
  });
}
