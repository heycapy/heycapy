import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { checkFields } from "@heycapy/core/buckets/fields";
import { FROM_TWEAKS, type BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { parseItemsRules } from "@heycapy/core/rules/parse";
import type { FollowableSetting } from "@heycapy/core/rules/schemas";
import { parseDurationToDays } from "@heycapy/core/time/duration";
import { parseBucketSettings } from "@/components/buckets/parseBucketSettings";
import { db } from "@/lib/db";
import { buckets } from "@/lib/db/schema";
import type { ActionResult } from "@/types/result";
import { saveBucketFields } from "./save-fields";
import { saveBucketSettings } from "./settings";

const ownValue = <T>(value: T | typeof FROM_TWEAKS | undefined, current: T): T =>
  value === undefined || value === FROM_TWEAKS ? current : value;

const findOwned = (userId: number, bucketId: number) =>
  db.query.buckets.findFirst({
    where: and(eq(buckets.id, bucketId), eq(buckets.userId, userId), isNull(buckets.deletedAt)),
  });

// The settings dialog saves everything it shows at once, an app only what was touched
export async function patchBucketSettings(
  userId: number,
  bucketId: number,
  { fields, ...settings }: BucketSettingsPatch
): Promise<ActionResult> {
  const checked = fields && checkFields(fields);
  if (checked && !checked.ok) return checked;
  if (!checked || Object.keys(settings).length > 0) {
    const saved = await patchRules(userId, bucketId, settings);
    if (!saved.ok || !checked) return saved;
  }
  // Read after the rules were saved: when to alert about overdue items is kept beside the fields
  const bucket = await findOwned(userId, bucketId);
  if (!bucket) return { ok: false, error: "Bucket not found" };
  await saveBucketFields(bucket, checked.fields);
  revalidatePath("/");
  return { ok: true };
}

async function patchRules(
  userId: number,
  bucketId: number,
  patch: Omit<BucketSettingsPatch, "fields">
): Promise<ActionResult> {
  const bucket = await findOwned(userId, bucketId);
  if (!bucket) return { ok: false, error: "Bucket not found" };

  const { name, defaultReminders, notifyAt, repeat, overdue, notifyOnArrival, ...items } = patch;
  const now = parseBucketSettings(bucket);
  const picked = { defaultReminders, notifyAt, repeat, overdue };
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
      notifyAt: ownValue(notifyAt, now.notifyAt) || undefined,
      defaultReminders: ownValue(defaultReminders, now.defaultReminders),
      repeat: ownValue(repeat, now.repeat),
    },
    ...((typeof overdue === "boolean" || notifyOnArrival !== undefined) && {
      notificationTriggers: {
        notifyOnArrival: notifyOnArrival ?? now.notifyOnArrival,
        notifyWhenOverdue: ownValue(overdue, now.notifyWhenOverdue),
        overdueRepeatHours: now.overdueRepeatHours,
        overdueFirstAlertMins: now.overdueFirstAlertMins,
      },
    }),
    useTweaks,
  });
}
