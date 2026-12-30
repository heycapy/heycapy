import { userWebhooks } from "@/lib/notifications/outgoing-webhooks";
import {
  AppId,
  invalidRequest,
  NO_STORE,
  requireSettingsCall,
} from "@/lib/notifications/v1-channels";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const [userId, refused] = await requireSettingsCall(request);
  if (refused) return refused;
  const id = AppId.safeParse((await params).id);
  if (!id.success) return invalidRequest();
  const app = (await userWebhooks(userId)).find((webhook) => webhook.id === id.data);
  if (!app) return Response.json({ error: "webhook not found" }, { status: 404 });
  return Response.json({ secret: app.secret }, NO_STORE);
}
