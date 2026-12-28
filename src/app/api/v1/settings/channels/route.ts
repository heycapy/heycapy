import { ChannelSetupPatch } from "@heycapy/core/reminders/settings";
import { patchChannelSetup } from "@/lib/notifications/channel-setup";
import { invalidRequest, requireSettingsCall, withSetup } from "@/lib/notifications/v1-channels";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const [userId, refused] = await requireSettingsCall(request);
  if (refused) return refused;
  return withSetup(userId, { ok: true });
}

export async function PATCH(request: Request) {
  const [userId, refused] = await requireSettingsCall(request);
  if (refused) return refused;
  const patch = ChannelSetupPatch.safeParse(await request.json().catch(() => null));
  if (!patch.success) return invalidRequest();
  return withSetup(userId, await patchChannelSetup(userId, patch.data));
}
