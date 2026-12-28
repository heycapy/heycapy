import { ReminderSettingsPatch } from "@heycapy/core/reminders/settings";
import { requireV1Session } from "@/lib/auth/v1-session";
import { patchReminderSettings } from "@/lib/notifications/reminder-settings";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const patch = ReminderSettingsPatch.safeParse(await request.json().catch(() => null));
  if (!patch.success) return Response.json({ error: "Invalid request" }, { status: 400 });

  const result = await patchReminderSettings(session.userId, patch.data);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return new Response(null, { status: 204 });
}
