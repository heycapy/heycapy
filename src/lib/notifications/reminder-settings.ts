import { eq } from "drizzle-orm";
import type { ReminderSettingsPatch } from "@heycapy/core/reminders/settings";
import { ReminderOffsets, type NotificationDefaults } from "@heycapy/core/rules/schemas";
import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";
import { parseNotificationDefaults } from "@/lib/buckets/follow";
import { applyNotificationDefaults } from "./defaults";
import { quietHoursError } from "./quiet-hours";

export type PatchResult = { ok: true } | { ok: false; error: string };

export async function patchReminderSettings(
  userId: number,
  { quietHours, defaultReminders, medium, ...rest }: ReminderSettingsPatch
): Promise<PatchResult> {
  const error = quietHours ? quietHoursError(quietHours.from, quietHours.to) : null;
  if (error) return { ok: false, error };

  const found = db.transaction((tx) => {
    const mine = eq(userSettings.userId, userId);
    const saved = tx
      .select({ notificationDefaults: userSettings.notificationDefaults })
      .from(userSettings)
      .where(mine)
      .get();
    if (!saved) return false;
    const defaults: NotificationDefaults = parseNotificationDefaults(saved.notificationDefaults);
    tx.update(userSettings)
      .set({
        ...(quietHours !== undefined && {
          quietHoursFrom: quietHours?.from ?? null,
          quietHoursTo: quietHours?.to ?? null,
        }),
        notificationDefaults: JSON.stringify({
          ...defaults,
          ...rest,
          ...(defaultReminders && { defaultReminders: ReminderOffsets.parse(defaultReminders) }),
          ...(medium !== undefined && { medium: medium && [...new Set(medium)] }),
        } satisfies NotificationDefaults),
        updatedAt: new Date(),
      })
      .where(mine)
      .run();
    return true;
  });
  if (!found) return { ok: false, error: "Settings not found" };

  await applyNotificationDefaults(userId);
  return { ok: true };
}
