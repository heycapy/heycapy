import { z } from "zod";
import type { ActionResult } from "@/types/result";
import { db } from "@/lib/db";
import { dataEvents } from "@/lib/events";
import { defaultChannels, getNotificationDefaults } from "@/lib/notifications/defaults";
import { refreshBucketReminders } from "@/lib/reminders/refresh";
import { JOIN_ERRORS } from "./constants";
import { redeemInvite } from "./invites";

const InviteCode = z.string().max(64);

export async function joinBucket(
  userId: number,
  code: unknown
): Promise<ActionResult<{ bucketId: number; bucketName: string; alreadyMember: boolean }>> {
  const parsed = InviteCode.safeParse(code);
  if (!parsed.success) return { ok: false, error: JOIN_ERRORS.invalid };

  const channels = await defaultChannels(userId, await getNotificationDefaults(userId));
  const result = redeemInvite(userId, parsed.data, channels);
  if (!result.ok) return { ok: false, error: JOIN_ERRORS[result.reason] };

  if (!result.alreadyMember) refreshBucketReminders(db, result.bucketId);
  dataEvents.emit("refresh", userId);
  return result;
}
