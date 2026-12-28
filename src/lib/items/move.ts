import type { ItemId } from "@/types/ids";
import type { ActionResult } from "@/types/result";
import type { DbHandle } from "@/lib/db/handle";
import { ITEM_GONE_ERROR, UNKNOWN_CLOCK_ERROR } from "@/constants";
import { findAccessibleItem } from "@/lib/buckets/access";
import { isKnownTimezone } from "@/lib/timezones/valid";
import { userTimezone } from "@/lib/reminders/refresh";
import { resolveDeadline } from "@heycapy/core/items/deadline";
import { moveOccurrence } from "./recurrence";

export function moveItem(
  h: DbHandle,
  userId: number,
  itemId: ItemId,
  deadline: string,
  now = new Date(),
  clock = userTimezone(h, userId)
): ActionResult {
  if (!isKnownTimezone(clock)) return { ok: false, error: UNKNOWN_CLOCK_ERROR };
  const item = findAccessibleItem(h, userId, itemId);
  if (!item) return { ok: false, error: ITEM_GONE_ERROR };

  const due = resolveDeadline(deadline, clock, item);
  if (!due.deadline || isNaN(due.deadline.getTime())) return { ok: false, error: "Invalid date" };

  const result = moveOccurrence(
    h,
    userId,
    itemId,
    due.deadline,
    now,
    due.deadlineTimezone ?? undefined
  );
  return result.ok ? { ok: true } : result;
}
