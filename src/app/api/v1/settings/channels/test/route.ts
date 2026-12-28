import { z } from "zod";
import { getChannelSettings } from "@/lib/notifications/channels";
import { sendTestWebhook } from "@/lib/notifications/outgoing-webhooks";
import { sendSavedTestEmail, sendTestNotification } from "@/lib/notifications/test-send";
import { done, invalidRequest, requireSettingsCall } from "@/lib/notifications/v1-channels";
import type { ActionResult } from "@/types/result";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Test = z.union([
  z.strictObject({ channel: z.enum(["telegram", "ntfy", "email"]) }),
  z.strictObject({ app: z.number().int().positive() }),
]);

// Only ever sends to what is saved
async function send(userId: number, test: z.infer<typeof Test>): Promise<ActionResult> {
  if ("app" in test) return sendTestWebhook(userId, test.app);
  if (test.channel === "email") return sendSavedTestEmail(userId);
  if (test.channel === "telegram") return sendTestNotification(userId, "telegram");
  const saved = await getChannelSettings(userId);
  return sendTestNotification(userId, "ntfy", {
    url: saved?.ntfyUrl ?? "",
    topic: saved?.ntfyTopic ?? "",
  });
}

export async function POST(request: Request) {
  const [userId, refused] = await requireSettingsCall(request);
  if (refused) return refused;
  const test = Test.safeParse(await request.json().catch(() => null));
  if (!test.success) return invalidRequest();
  return done(await send(userId, test.data));
}
