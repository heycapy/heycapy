import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { decryptValue, encryptValue } from "@/lib/crypto";
import { db } from "@/lib/db";
import { outgoingWebhooks } from "@/lib/db/schema";
import { isE2ETestMode } from "@/lib/e2e";
import { errorMessage } from "@/lib/errors";
import {
  APP_NAME,
  MAX_OUTGOING_WEBHOOKS,
  SETTINGS_URL_MAX_LENGTH,
  WEBHOOK_NAME_MAX_LENGTH,
} from "@/constants";
import type { ActionResult } from "@/types/result";
import { applyNotificationDefaults } from "./defaults";
import { dismissChannelFailures } from "./failures";
import { publicAddress } from "./public-address";
import { newWebhookMessageId, newWebhookSecret, sendWebhook } from "./webhook";

export type OutgoingWebhook = {
  id: number;
  name: string;
  url: string;
  secret: string;
  isDefault: boolean;
};

export const WebhookInput = z.object({
  id: z.number().int().positive().nullable(),
  name: z.string().trim().min(1, "give it a name").max(WEBHOOK_NAME_MAX_LENGTH),
  url: z.string().trim().min(1, "enter a url").max(SETTINGS_URL_MAX_LENGTH),
  isDefault: z.boolean(),
});

export async function userWebhooks(userId: number): Promise<OutgoingWebhook[]> {
  const rows = await db
    .select()
    .from(outgoingWebhooks)
    .where(eq(outgoingWebhooks.userId, userId))
    .orderBy(asc(outgoingWebhooks.id));
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    url: row.url,
    secret: decryptValue(row.secret),
    isDefault: row.isDefault,
  }));
}

export type WebhookInput = z.input<typeof WebhookInput>;

export async function saveWebhook(
  userId: number,
  input: WebhookInput
): Promise<ActionResult<{ webhook: OutgoingWebhook }>> {
  const parsed = WebhookInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { id, name, url, isDefault } = parsed.data;

  const existing = await userWebhooks(userId);
  const saved = id === null ? undefined : existing.find((w) => w.id === id);
  if (id !== null && !saved) return { ok: false, error: "webhook not found" };
  if (!saved && existing.length >= MAX_OUTGOING_WEBHOOKS) {
    return { ok: false, error: `you can have up to ${MAX_OUTGOING_WEBHOOKS} webhooks` };
  }
  if (existing.some((w) => w.id !== id && w.name.toLowerCase() === name.toLowerCase())) {
    return { ok: false, error: `you already have a webhook called ${name}` };
  }

  if (url !== saved?.url) {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      return { ok: false, error: "url is not valid" };
    }
    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
      return { ok: false, error: "url must start with http:// or https://" };
    }
    try {
      await publicAddress(parsedUrl.hostname);
    } catch (err) {
      return { ok: false, error: errorMessage(err) };
    }
  }

  if (saved) {
    await db
      .update(outgoingWebhooks)
      .set({ name, url, isDefault })
      .where(and(eq(outgoingWebhooks.id, saved.id), eq(outgoingWebhooks.userId, userId)));
    if (isDefault !== saved.isDefault) await applyNotificationDefaults(userId);
    return { ok: true, webhook: { ...saved, name, url, isDefault } };
  }

  const secret = newWebhookSecret();
  const [row] = await db
    .insert(outgoingWebhooks)
    .values({ userId: userId, name, url, isDefault, secret: encryptValue(secret) })
    .returning({ id: outgoingWebhooks.id });
  if (isDefault) await applyNotificationDefaults(userId);
  return { ok: true, webhook: { id: row.id, name, url, secret, isDefault } };
}

export async function deleteWebhook(userId: number, id: number): Promise<void> {
  // ids are never reused (autoincrement), so buckets that still list this one simply skip it
  await db
    .delete(outgoingWebhooks)
    .where(and(eq(outgoingWebhooks.id, id), eq(outgoingWebhooks.userId, userId)));
}

export async function sendTestWebhook(userId: number, id: number): Promise<ActionResult> {
  const webhook = (await userWebhooks(userId)).find((w) => w.id === id);
  if (!webhook) return { ok: false, error: "save the webhook first" };

  try {
    if (!isE2ETestMode()) {
      await sendWebhook(
        webhook.url,
        webhook.secret,
        newWebhookMessageId(),
        {
          type: "test",
          timestamp: new Date().toISOString(),
          data: { message: "your webhook is working", webhook: webhook.name },
        },
        `[${APP_NAME}] test: your webhook is working`
      );
    }
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }
  await dismissChannelFailures(userId, "webhook", webhook.id);
  return { ok: true };
}
