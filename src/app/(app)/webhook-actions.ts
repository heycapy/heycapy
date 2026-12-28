"use server";

import type { ActionResult } from "@/types/result";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { outgoingWebhooks } from "@/lib/db/schema";
import { encryptValue } from "@/lib/crypto";
import {
  deleteWebhook,
  saveWebhook,
  sendTestWebhook,
  userWebhooks,
  type OutgoingWebhook,
  type WebhookInput,
} from "@/lib/notifications/outgoing-webhooks";
import { newWebhookSecret } from "@/lib/notifications/webhook";

export async function getWebhooksAction(): Promise<ActionResult<{ webhooks: OutgoingWebhook[] }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  return { ok: true, webhooks: await userWebhooks(session.userId) };
}

export async function saveWebhookAction(
  input: WebhookInput
): Promise<ActionResult<{ webhook: OutgoingWebhook }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const result = await saveWebhook(session.userId, input);
  if (result.ok) revalidatePath("/");
  return result;
}

export async function deleteWebhookAction(id: number): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  await deleteWebhook(session.userId, id);
  revalidatePath("/");
  return { ok: true };
}

export async function newWebhookSecretAction(
  id: number
): Promise<ActionResult<{ secret: string }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const secret = newWebhookSecret();
  const updated = await db
    .update(outgoingWebhooks)
    .set({ secret: encryptValue(secret) })
    .where(and(eq(outgoingWebhooks.id, id), eq(outgoingWebhooks.userId, session.userId)))
    .returning({ id: outgoingWebhooks.id });
  if (updated.length === 0) return { ok: false, error: "webhook not found" };
  revalidatePath("/");
  return { ok: true, secret };
}

export async function sendTestWebhookAction(id: number): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const result = await sendTestWebhook(session.userId, id);
  if (result.ok) revalidatePath("/");
  return result;
}
