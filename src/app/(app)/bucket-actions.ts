"use server";

import type { ActionResult } from "@/types/result";
import { revalidatePath } from "next/cache";
import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { requireSession } from "./action-helpers";
import { db } from "@/lib/db";
import { bucketMembers, buckets, userSettings } from "@/lib/db/schema";
import { encryptValue, decryptValue, generateWebhookKey } from "@/lib/crypto";
import { z } from "zod";
import {
  BUCKET_NAME_MAX_LENGTH,
  BUCKET_ORDER_MAX,
  BUCKET_SORT,
  BUCKET_SORTS,
  DUPLICATE_BUCKET_NAME_ERROR,
  TELEGRAM_ALIAS_MAX_LENGTH,
  TELEGRAM_RESERVED_COMMANDS,
} from "@/constants";
import { createBucketFromTemplate, findBucketByName } from "@/lib/db/buckets";
import { refreshBucketReminders } from "@/lib/reminders/refresh";
import {
  saveBucketSettings,
  saveMemberChannels,
  type BucketSettingsInput,
  type MemberChannelsInput,
} from "@/lib/buckets/settings";
import {
  TELEGRAM_DEADLINE_PRESETS,
  TELEGRAM_RECURRING_OPTIONS,
  type TelegramBotConfig,
} from "@/components/buckets/constants";
import { checkFields } from "@/lib/buckets/field-schema";
import { saveBucketFields } from "@/lib/buckets/save-fields";

const TelegramBotConfigInput = z.object({
  alias: z
    .string()
    .regex(
      new RegExp(`^[a-z0-9_]{1,${TELEGRAM_ALIAS_MAX_LENGTH}}$`),
      `Alias must be 1-${TELEGRAM_ALIAS_MAX_LENGTH} lowercase letters, digits or underscores`
    )
    .nullable(),
  deadlinePresets: z
    .array(z.enum(TELEGRAM_DEADLINE_PRESETS.map((p) => p.value)))
    .min(1, "Pick at least one deadline button"),
  showRecurring: z.boolean(),
  defaultRecurring: z.enum(TELEGRAM_RECURRING_OPTIONS.map((o) => o.value)),
  timeSlots: z
    .array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Invalid time slot"))
    .min(1, "Pick at least one time")
    .max(24),
}) satisfies z.ZodType<TelegramBotConfig>;

export async function createBucketAction(
  templateId: number,
  name: string
): Promise<ActionResult<{ bucketId: number }>> {
  const session = await requireSession();

  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: "Name is required" };
  if (trimmed.length > BUCKET_NAME_MAX_LENGTH) return { ok: false, error: "Name too long" };

  if (await findBucketByName(session.userId, trimmed)) {
    return { ok: false, error: DUPLICATE_BUCKET_NAME_ERROR };
  }

  const template = await db.query.templates.findFirst({
    where: (t, { eq: qeq }) => qeq(t.id, templateId),
  });
  if (!template) return { ok: false, error: "Template not found" };

  const bucketId = await createBucketFromTemplate(session.userId, template, trimmed);
  if (bucketId === null) return { ok: false, error: "Template data is corrupted." };

  revalidatePath("/");
  return { ok: true, bucketId };
}

export async function updateBucketSettingsAction(
  bucketId: number,
  name: string,
  itemsRules: BucketSettingsInput["itemsRules"],
  notificationsRules: BucketSettingsInput["notificationsRules"],
  notificationTriggers?: BucketSettingsInput["notificationTriggers"],
  channels?: MemberChannelsInput,
  followsTweaks?: BucketSettingsInput["followsTweaks"]
): Promise<ActionResult> {
  const session = await requireSession();
  return saveBucketSettings(session.userId, bucketId, {
    name,
    itemsRules,
    notificationsRules,
    notificationTriggers,
    channels,
    followsTweaks,
  });
}

export async function updateMyChannelsAction(
  bucketId: number,
  channels: MemberChannelsInput
): Promise<ActionResult> {
  const session = await requireSession();
  return saveMemberChannels(session.userId, bucketId, channels);
}

export async function updateBucketTelegramConfigAction(
  bucketId: number,
  config: TelegramBotConfig
): Promise<ActionResult> {
  const session = await requireSession();
  const bucket = await db.query.buckets.findFirst({
    where: (b, { eq: qeq, and: qand }) => qand(qeq(b.id, bucketId), qeq(b.userId, session.userId)),
  });
  if (!bucket) return { ok: false, error: "Bucket not found" };

  const parsed = TelegramBotConfigInput.safeParse(config);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid telegram config" };
  }
  const { alias } = parsed.data;

  if (alias) {
    if ((TELEGRAM_RESERVED_COMMANDS as readonly string[]).includes(alias)) {
      return { ok: false, error: `/${alias} is a built-in bot command — pick another alias` };
    }
    const others = await db
      .select({ id: buckets.id, name: buckets.name, telegramConfig: buckets.telegramConfig })
      .from(buckets)
      .where(and(eq(buckets.userId, session.userId), isNull(buckets.deletedAt)));
    const clash = others.find((b) => {
      if (!b.telegramConfig || b.id === bucketId) return false;
      try {
        return (JSON.parse(b.telegramConfig) as { alias?: unknown }).alias === alias;
      } catch {
        return false;
      }
    });
    if (clash) return { ok: false, error: `/${alias} is already used by "${clash.name}"` };
  }

  await db
    .update(buckets)
    .set({ telegramConfig: JSON.stringify(parsed.data), updatedAt: new Date() })
    .where(and(eq(buckets.id, bucketId), eq(buckets.userId, session.userId)));
  revalidatePath("/");
  return { ok: true };
}

const BucketOrder = z.array(z.number().int().positive()).max(BUCKET_ORDER_MAX);

export async function reorderBucketsAction(orderedIds: number[]): Promise<ActionResult> {
  const session = await requireSession();
  const parsed = BucketOrder.safeParse(orderedIds);
  if (!parsed.success) return { ok: false, error: "Invalid bucket order" };

  // Dragging a tab means the person now wants their own order, starting from the one they saw
  db.transaction((tx) => {
    tx.update(userSettings)
      .set({ bucketSort: BUCKET_SORT.custom })
      .where(eq(userSettings.userId, session.userId))
      .run();
    parsed.data.forEach((bucketId, i) =>
      tx
        .update(bucketMembers)
        .set({ sortOrder: i })
        .where(and(eq(bucketMembers.bucketId, bucketId), eq(bucketMembers.userId, session.userId)))
        .run()
    );
  });

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setBucketSortAction(sort: string): Promise<ActionResult> {
  const session = await requireSession();
  const parsed = z.enum(BUCKET_SORTS).safeParse(sort);
  if (!parsed.success) return { ok: false, error: `Unknown bucket order "${sort}"` };
  await db
    .update(userSettings)
    .set({ bucketSort: parsed.data })
    .where(eq(userSettings.userId, session.userId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function archiveBucketAction(bucketId: number): Promise<ActionResult> {
  const session = await requireSession();

  await db
    .update(buckets)
    .set({ archivedAt: new Date() })
    .where(and(eq(buckets.id, bucketId), eq(buckets.userId, session.userId)));
  refreshBucketReminders(db, bucketId);

  revalidatePath("/");
  return { ok: true };
}

export async function restoreBucketAction(bucketId: number): Promise<ActionResult> {
  const session = await requireSession();

  await db
    .update(buckets)
    .set({ archivedAt: null })
    .where(and(eq(buckets.id, bucketId), eq(buckets.userId, session.userId)));
  refreshBucketReminders(db, bucketId);

  revalidatePath("/");
  return { ok: true };
}

export async function deleteBucketAction(bucketId: number): Promise<ActionResult> {
  const session = await requireSession();

  await db
    .update(buckets)
    .set({ deletedAt: new Date() })
    .where(and(eq(buckets.id, bucketId), eq(buckets.userId, session.userId)));
  refreshBucketReminders(db, bucketId);

  revalidatePath("/");
  return { ok: true };
}

export async function restoreDeletedBucketAction(bucketId: number): Promise<ActionResult> {
  const session = await requireSession();

  const bucket = await db.query.buckets.findFirst({
    where: (b, { eq: qeq, and: qand }) => qand(qeq(b.id, bucketId), qeq(b.userId, session.userId)),
  });
  if (!bucket) return { ok: false, error: "Bucket not found" };
  if (await findBucketByName(session.userId, bucket.name, bucketId)) {
    return {
      ok: false,
      error: `A bucket named "${bucket.name}" already exists. Rename it before restoring this one.`,
    };
  }

  await db
    .update(buckets)
    .set({ deletedAt: null })
    .where(and(eq(buckets.id, bucketId), eq(buckets.userId, session.userId)));
  refreshBucketReminders(db, bucketId);

  revalidatePath("/");
  return { ok: true };
}

export async function permanentlyDeleteBucketAction(bucketId: number): Promise<ActionResult> {
  const session = await requireSession();

  await db.delete(buckets).where(and(eq(buckets.id, bucketId), eq(buckets.userId, session.userId)));

  revalidatePath("/");
  return { ok: true };
}

export async function getArchivedBucketsAction(): Promise<
  ActionResult<{ buckets: (typeof buckets.$inferSelect)[] }>
> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };

  const result = await db
    .select()
    .from(buckets)
    .where(
      and(
        eq(buckets.userId, session.userId),
        isNotNull(buckets.archivedAt),
        isNull(buckets.deletedAt)
      )
    )
    .orderBy(desc(buckets.archivedAt));

  return { ok: true, buckets: result };
}

export async function updateBucketSchemaAction(
  bucketId: number,
  schema: unknown
): Promise<ActionResult> {
  const session = await requireSession();

  const bucket = await db.query.buckets.findFirst({
    where: (b, { eq: qeq, and: qand }) => qand(qeq(b.id, bucketId), qeq(b.userId, session.userId)),
  });
  if (!bucket) return { ok: false, error: "Bucket not found" };

  const fields =
    schema && typeof schema === "object" ? (schema as { fields?: unknown }).fields : undefined;
  const checked = checkFields(fields ?? []);
  if (!checked.ok) return { ok: false, error: checked.error };
  await saveBucketFields(bucket, checked.fields);

  revalidatePath("/");
  return { ok: true };
}

export async function rotateWebhookKeyAction(
  bucketId: number
): Promise<ActionResult<{ key: string }>> {
  const session = await requireSession();

  const bucket = await db.query.buckets.findFirst({
    where: (b, { eq: qeq, and: qand }) => qand(qeq(b.id, bucketId), qeq(b.userId, session.userId)),
  });
  if (!bucket) return { ok: false, error: "Bucket not found" };

  const key = generateWebhookKey();
  await db
    .update(buckets)
    .set({ webhookKey: encryptValue(key), updatedAt: new Date() })
    .where(and(eq(buckets.id, bucketId), eq(buckets.userId, session.userId)));

  revalidatePath("/");
  return { ok: true, key };
}

export async function getWebhookKeyAction(
  bucketId: number
): Promise<ActionResult<{ key: string }>> {
  const session = await requireSession();

  const bucket = await db.query.buckets.findFirst({
    where: (b, { eq: qeq, and: qand }) => qand(qeq(b.id, bucketId), qeq(b.userId, session.userId)),
  });
  if (!bucket) return { ok: false, error: "Bucket not found" };
  if (!bucket.webhookKey) return { ok: false, error: "No webhook key set" };

  return { ok: true, key: decryptValue(bucket.webhookKey) };
}
