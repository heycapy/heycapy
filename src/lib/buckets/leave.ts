import { db } from "@/lib/db";
import { dataEvents } from "@/lib/events";
import { refreshBucketReminders } from "@/lib/reminders/refresh";
import type { ActionResult } from "@/types/result";
import { MEMBER_ERRORS } from "./constants";
import { leaveBucket } from "./members";

export function leaveBucketNow(userId: number, bucketId: number): ActionResult {
  const result = leaveBucket(userId, bucketId);
  if (!result.ok) return { ok: false, error: MEMBER_ERRORS[result.reason] };
  refreshBucketReminders(db, bucketId);
  dataEvents.emit("refresh", userId);
  return { ok: true };
}
