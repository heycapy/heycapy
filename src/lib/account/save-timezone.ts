import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";
import { refreshUserReminders } from "@/lib/reminders/refresh";
import { isKnownTimezone } from "@/lib/timezones/valid";
import type { ActionResult } from "@/types/result";

export async function saveTimezone(userId: number, timezone: string): Promise<ActionResult> {
  if (!isKnownTimezone(timezone)) {
    return { ok: false, error: `Unknown timezone "${timezone}" — use one like Europe/London` };
  }
  await db.update(userSettings).set({ timezone }).where(eq(userSettings.userId, userId));
  refreshUserReminders(db, userId);
  return { ok: true };
}
