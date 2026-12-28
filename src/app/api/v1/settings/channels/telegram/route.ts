import { createTelegramLink, disconnectTelegram } from "@/lib/notifications/telegram-setup";
import { done, requireSettingsCall, withSetup } from "@/lib/notifications/v1-channels";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const [userId, refused] = await requireSettingsCall(request);
  if (refused) return refused;
  const link = await createTelegramLink(userId, request.headers);
  return link.ok ? Response.json({ url: link.url }) : done(link);
}

export async function DELETE(request: Request) {
  const [userId, refused] = await requireSettingsCall(request);
  if (refused) return refused;
  await disconnectTelegram(userId);
  return withSetup(userId, { ok: true });
}
