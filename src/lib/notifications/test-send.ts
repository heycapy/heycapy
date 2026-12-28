import { eq } from "drizzle-orm";
import { APP_NAME, EMAIL_COLORS } from "@/constants";
import { decryptValue } from "@/lib/crypto";
import { db } from "@/lib/db";
import { users, userSettings } from "@/lib/db/schema";
import { isE2ETestMode } from "@/lib/e2e";
import { emailLayout } from "@/lib/email/layout";
import { errorMessage } from "@/lib/errors";
import { markGuideTaskDone } from "@/lib/guide/guide";
import type { ActionResult } from "@/types/result";
import { sendNotificationEmail, type UserEmailConfig } from "./email";
import { dismissChannelFailures } from "./failures";
import { sendNtfy } from "./ntfy";
import { sendTelegram } from "./telegram";
import { sendWebPush } from "./web-push";

type TestResult = ActionResult<{ credits?: number }>;

export type TestEmailConfig = {
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string | null; // null = use saved encrypted value from DB
  sendTo: string;
};

// What is typed in the settings, before it's saved
export async function sendTestEmail(userId: number, config: TestEmailConfig): Promise<TestResult> {
  if (!config.smtpHost) return { ok: false, error: "SMTP host is required" };
  if (!config.sendTo) return { ok: false, error: "Recipient email is required" };

  const parsedPort = config.smtpPort ? parseInt(config.smtpPort, 10) : null;

  let smtpPass: string | null = config.smtpPass;
  if (!smtpPass) {
    const saved = await db.query.userSettings.findFirst({
      where: eq(userSettings.userId, userId),
    });
    smtpPass = saved?.smtpPass ? decryptValue(saved.smtpPass) : null;
  }

  return deliverTestEmail(userId, config.sendTo, {
    emailProvider: "smtp",
    smtpHost: config.smtpHost,
    smtpPort: parsedPort && !isNaN(parsedPort) ? parsedPort : null,
    smtpUser: config.smtpUser || null,
    smtpPass,
    smtpFrom: config.smtpUser || null,
  });
}

// What reminders use: the person's own mail server, or this server's when they have none
export async function sendSavedTestEmail(userId: number): Promise<TestResult> {
  const [row] = await db
    .select({ settings: userSettings, email: users.email })
    .from(userSettings)
    .innerJoin(users, eq(users.id, userSettings.userId))
    .where(eq(userSettings.userId, userId));
  if (!row) return { ok: false, error: "Settings not found" };
  const { settings, email } = row;
  return deliverTestEmail(
    userId,
    settings.notificationEmailTo ?? email,
    settings.smtpHost
      ? { ...settings, smtpPass: settings.smtpPass ? decryptValue(settings.smtpPass) : null }
      : undefined
  );
}

async function deliverTestEmail(
  userId: number,
  to: string,
  config: UserEmailConfig | undefined
): Promise<TestResult> {
  try {
    await sendNotificationEmail(
      {
        to,
        subject: `[${APP_NAME}] smtp test`,
        text: "your smtp is working correctly.",
        html: emailLayout({
          label: "smtp test",
          preheader: "your smtp is working correctly",
          body: `<p style="margin:0;font-size:14px;line-height:1.6;color:${EMAIL_COLORS.text};">your smtp is working correctly.</p>`,
        }),
      },
      config
    );
    await dismissChannelFailures(userId, "email");
    const credits = await markGuideTaskDone(userId, "smtp");
    return { ok: true, ...(credits > 0 && { credits }) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to send test email" };
  }
}

export async function sendTestNotification(
  userId: number,
  channel: "ntfy" | "telegram" | "push",
  ntfy?: { url: string; topic: string }
): Promise<ActionResult> {
  const title = `[${APP_NAME}] test`;
  const message = "your notifications are working";

  let send: () => Promise<void>;
  if (channel === "ntfy") {
    const url = ntfy?.url.trim() ?? "";
    const topic = ntfy?.topic.trim() ?? "";
    if (!url || !topic) return { ok: false, error: "enter a server url and topic first" };
    let protocol: string;
    try {
      protocol = new URL(url).protocol;
    } catch {
      return { ok: false, error: "server url is not valid" };
    }
    if (protocol !== "https:" && protocol !== "http:") {
      return { ok: false, error: "server url must start with http:// or https://" };
    }
    send = () => sendNtfy(url, topic, title, message);
  } else if (channel === "push") {
    send = () => sendWebPush(userId, { title, body: message });
  } else {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const settings = await db.query.userSettings.findFirst({
      where: eq(userSettings.userId, userId),
    });
    if (!botToken) return { ok: false, error: "telegram isn't enabled on this server" };
    if (!settings?.telegramChatId) return { ok: false, error: "connect telegram first" };
    const chatId = settings.telegramChatId;
    send = () => sendTelegram(botToken, chatId, `${title}\n${message}`);
  }

  try {
    if (!isE2ETestMode()) await send();
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }
  await dismissChannelFailures(userId, channel);
  return { ok: true };
}
