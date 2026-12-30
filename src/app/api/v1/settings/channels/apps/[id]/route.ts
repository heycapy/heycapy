import { WebhookInput, deleteWebhook, saveWebhook } from "@/lib/notifications/outgoing-webhooks";
import {
  AppId,
  invalidRequest,
  requireSettingsCall,
  withSetup,
} from "@/lib/notifications/v1-channels";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ChangedApp = WebhookInput.omit({ id: true });
type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  const [userId, refused] = await requireSettingsCall(request);
  if (refused) return refused;
  const id = AppId.safeParse((await params).id);
  const app = ChangedApp.safeParse(await request.json().catch(() => null));
  if (!id.success || !app.success) return invalidRequest();
  return withSetup(userId, await saveWebhook(userId, { ...app.data, id: id.data }));
}

export async function DELETE(request: Request, { params }: Context) {
  const [userId, refused] = await requireSettingsCall(request);
  if (refused) return refused;
  const id = AppId.safeParse((await params).id);
  if (!id.success) return invalidRequest();
  await deleteWebhook(userId, id.data);
  return withSetup(userId, { ok: true });
}
