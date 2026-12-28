import { WebhookInput, saveWebhook } from "@/lib/notifications/outgoing-webhooks";
import { invalidRequest, requireSettingsCall, withSetup } from "@/lib/notifications/v1-channels";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NewApp = WebhookInput.omit({ id: true });

export async function POST(request: Request) {
  const [userId, refused] = await requireSettingsCall(request);
  if (refused) return refused;
  const app = NewApp.safeParse(await request.json().catch(() => null));
  if (!app.success) return invalidRequest();
  return withSetup(userId, await saveWebhook(userId, { ...app.data, id: null }));
}
