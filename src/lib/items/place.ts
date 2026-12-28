import { and, asc, eq, isNull } from "drizzle-orm";
import { placedAfter } from "@heycapy/core/items/place";
import { ITEM_GONE_ERROR } from "@/constants";
import { findAccessibleItem } from "@/lib/buckets/access";
import type { DbHandle } from "@/lib/db/handle";
import { items } from "@/lib/db/schema";
import type { ItemId } from "@/types/ids";
import type { ActionResult } from "@/types/result";
import { reorderItems } from "./reorder";

// Moves one item in its bucket's own order, so people arranging a bucket at the same time don't
// undo each other's work
export function placeItem(
  h: DbHandle,
  userId: number,
  id: ItemId,
  after: ItemId | null
): ActionResult {
  return h.transaction((tx) => {
    const item = findAccessibleItem(tx, userId, id);
    if (!item) return { ok: false, error: ITEM_GONE_ERROR };
    const ids = tx
      .select({ id: items.id })
      .from(items)
      .where(and(eq(items.bucketId, item.bucketId), isNull(items.deletedAt)))
      .orderBy(asc(items.sortOrder), asc(items.createdAt), asc(items.id))
      .all()
      .map((row) => row.id);
    const placed = placedAfter(ids, id, after);
    return placed === ids ? { ok: true } : reorderItems(tx, userId, item.bucketId, placed);
  });
}
