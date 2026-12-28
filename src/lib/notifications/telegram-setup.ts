import { eq } from "drizzle-orm";
import { TELEGRAM_API_BASE, TELEGRAM_LINK_BASE } from "@/constants";
import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";
import { isE2ETestMode } from "@/lib/e2e";
import type { ActionResult } from "@/types/result";
import { applyNotificationDefaults } from "./defaults";
import { createTelegramLinkCode } from "./telegram-link";
import { telegramWebhookSecret } from "./telegram-webhook";

function appUrlOf(headers: Headers): string {
  const proto = headers.get("x-forwarded-proto") ?? "http";
  const host = headers.get("host") ?? "localhost:3000";
  return process.env.APP_URL ?? `${proto}://${host}`;
}

async function setupBot(appUrl: string): Promise<ActionResult<{ botUsername: string }>> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return { ok: false, error: "TELEGRAM_BOT_TOKEN is not set in .env" };
  // Tests must never repoint the real bot
  if (isE2ETestMode()) return { ok: true, botUsername: "heycapy_test_bot" };

  const webhookUrl = `${appUrl}/api/telegram`;

  try {
    const [webhookRes, meRes] = await Promise.all([
      fetch(`${TELEGRAM_API_BASE}/bot${botToken}/setWebhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: webhookUrl, secret_token: telegramWebhookSecret(botToken) }),
      }),
      fetch(`${TELEGRAM_API_BASE}/bot${botToken}/getMe`),
    ]);

    if (!meRes.ok) return { ok: false, error: "Invalid bot token — check TELEGRAM_BOT_TOKEN" };

    type TelegramMeResult = { ok: boolean; result?: { username?: string } };
    const meJson = (await meRes.json()) as TelegramMeResult;
    const botUsername = meJson.result?.username ?? "your bot";

    if (!webhookRes.ok) {
      return { ok: false, error: `Webhook registration failed — check APP_URL in .env` };
    }

    return { ok: true, botUsername };
  } catch {
    return { ok: false, error: "Could not reach Telegram API" };
  }
}

// The headers of the request say where Telegram can reach this server, when APP_URL doesn't
export async function createTelegramLink(
  userId: number,
  headers: Headers
): Promise<ActionResult<{ url: string }>> {
  const setup = await setupBot(appUrlOf(headers));
  if (!setup.ok) return setup;
  const code = await createTelegramLinkCode(userId);
  return { ok: true, url: `${TELEGRAM_LINK_BASE}/${setup.botUsername}?start=${code}` };
}

export async function disconnectTelegram(userId: number): Promise<void> {
  await db
    .update(userSettings)
    .set({ telegramChatId: null, notificationsTelegram: false })
    .where(eq(userSettings.userId, userId));
  await applyNotificationDefaults(userId);
}
