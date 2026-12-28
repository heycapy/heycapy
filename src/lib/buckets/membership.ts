import { db } from "@/lib/db";
import { dataEvents } from "@/lib/events";
import { refreshBucketReminders } from "@/lib/reminders/refresh";
import type { ActionResult } from "@/types/result";
import { MEMBER_ERRORS } from "./constants";
import { leaveBucket, removeMember, transferOwnership, type MemberChangeResult } from "./members";

// tell: whose screen has to change besides the caller's
function finish(result: MemberChangeResult, bucketId: number, tell: number): ActionResult {
  if (!result.ok) return { ok: false, error: MEMBER_ERRORS[result.reason] };
  refreshBucketReminders(db, bucketId);
  dataEvents.emit("refresh", tell);
  return { ok: true };
}

export const leaveBucketNow = (userId: number, bucketId: number): ActionResult =>
  finish(leaveBucket(userId, bucketId), bucketId, userId);

export const removeMemberNow = (
  ownerId: number,
  bucketId: number,
  memberId: number
): ActionResult => finish(removeMember(ownerId, bucketId, memberId), bucketId, memberId);

export const transferOwnershipNow = (
  ownerId: number,
  bucketId: number,
  newOwnerId: number
): ActionResult => finish(transferOwnership(ownerId, bucketId, newOwnerId), bucketId, newOwnerId);
