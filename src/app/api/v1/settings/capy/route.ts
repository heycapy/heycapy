import { CapySettingsPatch } from "@heycapy/core/capy/settings";
import { getCapySettings, patchCapySettings } from "@/lib/ai/capy-settings";
import { requireV1Session } from "@/lib/auth/v1-session";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const settings = getCapySettings(session.userId);
  if (!settings) return Response.json({ error: "Settings not found" }, { status: 404 });
  return Response.json(settings, { headers: { "cache-control": "no-store" } });
}

export async function PATCH(request: Request) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;

  const patch = CapySettingsPatch.safeParse(await request.json().catch(() => null));
  if (!patch.success) return Response.json({ error: "Invalid request" }, { status: 400 });

  const result = await patchCapySettings(session.userId, patch.data);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json(result.settings);
}
