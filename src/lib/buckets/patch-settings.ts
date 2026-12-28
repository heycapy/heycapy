import { and, eq, isNull } from "drizzle-orm";
import { FROM_TWEAKS, type BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { parseItemsRules } from "@heycapy/core/rules/parse";
import type { FollowableSetting } from "@heycapy/core/rules/schemas";
import { parseDurationToDays } from "@heycapy/core/time/duration";
import { parseBucketSettings } from "@/components/buckets/parseBucketSettings";
import { db } from "@/lib/db";
import { buckets } from "@/lib/db/schema";
import type { ActionResult } from "@/types/result";
import { saveBucketSettings } from "./settings";

const ownValue = <T>(value: T | typeof FROM_TWEAKS | undefined, current: T): T =>
  value === undefined || value === FROM_TWEAKS ? current : value;

// The settings dialog saves everything it shows at once, an app only what was touched
export async function patchBucketSettings(
  userId: number,
  bucketId: number,
  patch: BucketSettingsPatch
): Promise<ActionResult> {
  const bucket = await db.query.buckets.findFirst({
    where: and(eq(buckets.id, bucketId), eq(buckets.userId, userId), isNull(buckets.deletedAt)),
  });
  if (!bucket) return { ok: false, error: "Bucket not found" };

  const { name, defaultReminders, repeat, overdue, ...items } = patch;
  const now = parseBucketSettings(bucket);
  const picked = { defaultReminders, repeat, overdue };
  const useTweaks = (Object.keys(picked) as (keyof typeof picked & FollowableSetting)[]).filter(
    (key) => picked[key] === FROM_TWEAKS
  );

  return saveBucketSettings(userId, bucketId, {
    name: name ?? now.name,
    itemsRules: {
      ...parseItemsRules(bucket.itemsRules),
      showCompleted: now.showCompleted,
      defaultDeadlineOffsetDays: parseDurationToDays(now.defaultDeadlineOffset),
      ...items,
    },
    notificationsRules: {
      notifyAt: now.notifyAt || undefined,
      defaultReminders: ownValue(defaultReminders, now.defaultReminders),
      repeat: ownValue(repeat, now.repeat),
    },
    ...(typeof overdue === "boolean" && {
      notificationTriggers: {
        notifyOnArrival: now.notifyOnArrival,
        notifyWhenOverdue: overdue,
        overdueRepeatHours: now.overdueRepeatHours,
        overdueFirstAlertMins: now.overdueFirstAlertMins,
      },
    }),
    useTweaks,
  });
}
