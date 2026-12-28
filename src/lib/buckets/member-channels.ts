import { and, eq } from "drizzle-orm";
import type { BucketChannels } from "@heycapy/core/buckets/settings";
import { memberChannels } from "@heycapy/core/rules/parse";
import { MemberChannels } from "@heycapy/core/rules/schemas";
import { db } from "@/lib/db";
import { bucketMembers } from "@/lib/db/schema";
import { getChannelSettings, workingChannels } from "@/lib/notifications/channels";
import type { ActionResult } from "@/types/result";

// Where this person's reminders for the bucket go, and what they could pick
export async function getBucketChannels(
  userId: number,
  bucketId: number
): Promise<ActionResult<{ channels: BucketChannels }>> {
  const member = await db.query.bucketMembers.findFirst({
    columns: { channels: true },
    where: and(eq(bucketMembers.bucketId, bucketId), eq(bucketMembers.userId, userId)),
  });
  if (!member) return { ok: false, error: "Bucket not found" };
  const { medium, webhooks, followsTweaks } = memberChannels(member.channels);
  const settings = await getChannelSettings(userId);
  return {
    ok: true,
    channels: {
      followsTweaks: followsTweaks ?? false,
      medium,
      webhooks,
      working: MemberChannels.shape.medium.parse(settings ? workingChannels(settings) : []),
      apps: (settings?.webhooks ?? []).map(({ id, name }) => ({ id, name })),
    },
  };
}
