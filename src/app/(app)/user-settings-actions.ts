"use server";

import type { ActionResult } from "@/types/result";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getSession, deleteSession } from "@/lib/auth/session";
import { revokeAllApiTokens } from "@/lib/auth/api-tokens";
import { isHosted } from "@/lib/credits";
import { db } from "@/lib/db";
import { users, userSettings } from "@/lib/db/schema";
import { encryptValue, decryptValue } from "@/lib/crypto";
import { storedKeybindsSchema } from "@/lib/keybinds/schema";
import { refreshUserReminders } from "@/lib/reminders/refresh";
import {
  applyNotificationDefaults,
  defaultChannels,
  getNotificationDefaults,
} from "@/lib/notifications/defaults";
import { parseNotificationDefaults } from "@/lib/buckets/follow";
import { MemberChannels, NotificationDefaults } from "@heycapy/core/rules/schemas";
import { saveTimezone } from "@/lib/account/save-timezone";
import { isKnownTimezone } from "@/lib/timezones/valid";
import { placeName } from "@/lib/timezones/place";
import { parseClock } from "@heycapy/core/time/zoned";
import { ALL_CHANNELS, getChannelSettings, workingChannels } from "@/lib/notifications/channels";
import { quietHoursError } from "@/lib/notifications/quiet-hours";
import { publicAddress } from "@/lib/notifications/public-address";
import { createTelegramLink, disconnectTelegram } from "@/lib/notifications/telegram-setup";
import { dismissChannelFailures } from "@/lib/notifications/failures";
import {
  sendTestEmail,
  sendTestNotification,
  type TestEmailConfig,
} from "@/lib/notifications/test-send";
import type { NotificationMedium } from "@/lib/notifications/queue";
import { errorMessage } from "@/lib/errors";
import { CUSTOM_PROMPT_MAX_LENGTH, type PersonalityTone } from "@heycapy/core/capy/settings";
import { customPromptError } from "@/lib/ai/capy-settings";
import {
  AI_COMPACT_THRESHOLD_MAX,
  AI_COMPACT_THRESHOLD_MIN,
  BAR_ADDS,
  BAR_BUCKETS,
  CUSTOM_PROMPT_REQUIRED_ERROR,
  CONTROL_SIZES,
  HANDS,
  LIST_BACKGROUNDS,
  PAPER_STRENGTH,
  TEXT_SIZES,
  TICK_SOUNDS,
  LOOKS,
} from "@/constants";
import { markGuideTaskDone } from "@/lib/guide/guide";
import {
  AIKeyEditsSchema,
  aiKeyViews,
  applyAIKeyEdits,
  applyKeyEdit,
  KeyEditSchema,
  keyView,
  savedAIKeysOf,
  storeSavedAIKeys,
  type AIKeyEdits,
  type AIKeyViews,
  type KeyEdit,
  type KeyView,
} from "@/lib/ai/saved-keys";

type UserSettingsUpdate = {
  personalityTone: PersonalityTone;
  personalityEmoji: boolean;
  personalityCustomPrompt: string | null;
  timezone: string;
  aiProvider: "ollama" | "openai" | "anthropic" | "groq" | "gemini" | null;
  aiKeyEdits: AIKeyEdits;
  aiOllamaUrl: string | null;
  aiUseOwnKey: boolean;
  aiCompactThreshold: number;
  aiNotifyMessages: boolean;
  notificationsEmail: boolean;
  notificationEmailTo: string | null;
  notificationsPush: boolean;
  ntfyUrl: string | null;
  ntfyTopic: string | null;
  notificationsTelegram: boolean;
  transcriptionProvider: string | null;
  transcriptionKeyEdit: KeyEdit;
  transcriptionModel: string | null;
  emailProvider: string | null;
  smtpHost: string | null;
  smtpPort: number | null;
  smtpUser: string | null;
  smtpPass: string | null;
  smtpFrom: string | null;
  quietHoursFrom: string | null;
  quietHoursTo: string | null;
  notificationDefaults: NotificationDefaults;
};

export async function getUserSettingsAction(): Promise<
  ActionResult<{
    settings: typeof userSettings.$inferSelect;
    userEmail: string;
    username: string | null;
    smtpPassSaved: boolean;
    telegramBotConfigured: boolean;
    hosted: boolean;
    aiKeys: AIKeyViews;
    transcriptionKey: KeyView;
    notificationDefaults: NotificationDefaults;
    workingChannels: NonNullable<NotificationDefaults["medium"]>;
  }>
> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };

  const [settings, user, channelSettings] = await Promise.all([
    db.query.userSettings.findFirst({
      where: (s, { eq: qeq }) => qeq(s.userId, session.userId),
    }),
    db.query.users.findFirst({ where: eq(users.id, session.userId) }),
    getChannelSettings(session.userId),
  ]);
  if (!settings) return { ok: false, error: "Settings not found" };

  return {
    ok: true,
    userEmail: user?.email ?? session.email,
    username: user?.username ?? null,
    smtpPassSaved: !!settings.smtpPass,
    telegramBotConfigured: !!process.env.TELEGRAM_BOT_TOKEN,
    hosted: isHosted(),
    aiKeys: aiKeyViews(savedAIKeysOf(settings)),
    transcriptionKey: keyView(
      settings.transcriptionApiKey ? decryptValue(settings.transcriptionApiKey) : null
    ),
    notificationDefaults: parseNotificationDefaults(settings.notificationDefaults),
    workingChannels: MemberChannels.shape.medium.parse(
      channelSettings ? workingChannels(channelSettings) : []
    ),
    // keys and passwords are write-only: once saved they never go back to the browser
    settings: {
      ...settings,
      aiApiKey: null,
      aiSavedKeys: null,
      transcriptionApiKey: null,
      smtpPass: null,
      telegramLinkCodeHash: null,
    },
  };
}

export async function updateUserSettingsAction(
  data: UserSettingsUpdate
): Promise<ActionResult<{ aiChanged: boolean }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };

  if (data.timezone && !isKnownTimezone(data.timezone)) {
    return { ok: false, error: `Unknown timezone "${data.timezone}" — use one like Europe/London` };
  }
  const customPrompt = data.personalityCustomPrompt?.trim() || null;
  if (data.personalityTone === "custom" && !customPrompt) {
    return { ok: false, error: CUSTOM_PROMPT_REQUIRED_ERROR };
  }
  if (customPrompt && customPrompt.length > CUSTOM_PROMPT_MAX_LENGTH) {
    return { ok: false, error: "Custom prompt too long" };
  }
  if (
    !Number.isInteger(data.aiCompactThreshold) ||
    data.aiCompactThreshold < AI_COMPACT_THRESHOLD_MIN ||
    data.aiCompactThreshold > AI_COMPACT_THRESHOLD_MAX
  ) {
    return {
      ok: false,
      error: `Autocompact must be a whole number from ${AI_COMPACT_THRESHOLD_MIN} to ${AI_COMPACT_THRESHOLD_MAX}`,
    };
  }

  const quietError = quietHoursError(data.quietHoursFrom, data.quietHoursTo);
  if (quietError) return { ok: false, error: quietError };
  const notificationDefaults = NotificationDefaults.safeParse(data.notificationDefaults);
  if (
    !notificationDefaults.success ||
    (notificationDefaults.data.notifyAt && parseClock(notificationDefaults.data.notifyAt) === null)
  ) {
    return { ok: false, error: "Invalid bucket defaults" };
  }

  const keyEdits = AIKeyEditsSchema.safeParse(data.aiKeyEdits);
  const transcriptionKeyEdit = KeyEditSchema.safeParse(data.transcriptionKeyEdit);
  if (!keyEdits.success || !transcriptionKeyEdit.success) {
    return { ok: false, error: "An AI key or model is too long" };
  }

  const saved = await db.query.userSettings.findFirst({
    where: eq(userSettings.userId, session.userId),
  });
  const promptError = await customPromptError(
    { tone: data.personalityTone, prompt: customPrompt },
    saved
  );
  if (promptError) return { ok: false, error: promptError };
  const aiKeys = applyAIKeyEdits(saved ? savedAIKeysOf(saved) : {}, keyEdits.data);
  const active = data.aiProvider ? aiKeys[data.aiProvider] : undefined;
  const aiApiKey = active?.apiKey || null;
  const aiModel = active?.model || null;
  const savedTranscriptionKey = saved?.transcriptionApiKey
    ? decryptValue(saved.transcriptionApiKey)
    : null;
  const transcriptionApiKey = applyKeyEdit(savedTranscriptionKey, transcriptionKeyEdit.data);

  const aiChanged =
    saved?.aiProvider !== data.aiProvider ||
    (saved.aiApiKey ? decryptValue(saved.aiApiKey) : null) !== aiApiKey ||
    saved.aiModel !== aiModel ||
    saved.aiOllamaUrl !== (data.aiOllamaUrl || null) ||
    saved.aiUseOwnKey !== data.aiUseOwnKey;

  const addressError = await userServerAddressError(data, saved);
  if (addressError) return { ok: false, error: addressError };

  await db
    .update(userSettings)
    .set({
      ...(aiChanged ? { aiKeyStatus: null, aiKeyError: null, aiKeyCheckedAt: null } : {}),
      personalityTone: data.personalityTone,
      personalityEmoji: data.personalityEmoji,
      personalityCustomPrompt: customPrompt,
      timezone: data.timezone || "UTC",
      aiProvider: data.aiProvider,
      aiApiKey: aiApiKey && encryptValue(aiApiKey),
      aiModel,
      aiSavedKeys: storeSavedAIKeys(aiKeys),
      aiOllamaUrl: data.aiOllamaUrl || null,
      aiUseOwnKey: data.aiUseOwnKey,
      aiCompactThreshold: data.aiCompactThreshold,
      aiNotifyMessages: data.aiNotifyMessages,
      notificationsEmail: data.notificationsEmail,
      notificationEmailTo: data.notificationEmailTo || null,
      notificationsPush: data.notificationsPush,
      ntfyUrl: data.ntfyUrl || null,
      ntfyTopic: data.ntfyTopic || null,
      notificationsTelegram: data.notificationsTelegram,
      transcriptionProvider: data.transcriptionProvider || null,
      transcriptionApiKey: transcriptionApiKey && encryptValue(transcriptionApiKey),
      transcriptionModel: data.transcriptionModel || null,
      emailProvider: data.emailProvider || null,
      smtpHost: data.smtpHost || null,
      smtpPort: data.smtpPort || null,
      smtpUser: data.smtpUser || null,
      ...(data.smtpPass ? { smtpPass: encryptValue(data.smtpPass) } : {}),
      smtpFrom: data.smtpFrom || null,
      quietHoursFrom: data.quietHoursFrom,
      quietHoursTo: data.quietHoursTo,
      notificationDefaults: JSON.stringify(notificationDefaults.data),
      updatedAt: new Date(),
    })
    .where(eq(userSettings.userId, session.userId));
  await applyNotificationDefaults(session.userId);
  revalidatePath("/");

  return { ok: true, aiChanged };
}

async function userServerAddressError(
  data: UserSettingsUpdate,
  saved: { ntfyUrl: string | null; smtpHost: string | null; aiOllamaUrl: string | null } | undefined
): Promise<string | null> {
  const hosts: string[] = [];
  if (data.aiOllamaUrl && data.aiOllamaUrl !== saved?.aiOllamaUrl) {
    const url = URL.canParse(data.aiOllamaUrl) ? new URL(data.aiOllamaUrl) : null;
    if (!url || (url.protocol !== "http:" && url.protocol !== "https:")) {
      return "ollama url is not valid";
    }
    hosts.push(url.hostname);
  }
  if (data.ntfyUrl && data.ntfyUrl !== saved?.ntfyUrl) {
    try {
      hosts.push(new URL(data.ntfyUrl).hostname);
    } catch {
      return "ntfy server url is not valid";
    }
  }
  if (data.emailProvider === "smtp" && data.smtpHost && data.smtpHost !== saved?.smtpHost) {
    hosts.push(data.smtpHost);
  }
  try {
    for (const host of hosts) await publicAddress(host);
  } catch (err) {
    return errorMessage(err);
  }
  return null;
}

export async function logoutAction() {
  await deleteSession();
  redirect("/login");
}

// Ends every session of this user, on every device, including this one
export async function logoutEverywhereAction() {
  const session = await getSession();
  if (session) {
    db.transaction((tx) => {
      tx.update(users)
        .set({ sessionVersion: sql`${users.sessionVersion} + 1` })
        .where(eq(users.id, session.userId))
        .run();
      revokeAllApiTokens(tx, session.userId);
    });
  }
  await deleteSession();
  redirect("/login");
}

export async function createTelegramLinkAction(): Promise<ActionResult<{ url: string }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  return createTelegramLink(session.userId, await headers());
}

export async function disconnectTelegramAction(): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  await disconnectTelegram(session.userId);
  revalidatePath("/");
  return { ok: true };
}

export async function getBucketDefaultsAction(): Promise<{
  rules: NotificationDefaults;
  channels: MemberChannels;
} | null> {
  const session = await getSession();
  if (!session) return null;
  const rules = await getNotificationDefaults(session.userId);
  return { rules, channels: await defaultChannels(session.userId, rules) };
}

export async function getNotifAvailabilityAction(): Promise<{
  email: boolean;
  ntfy: boolean;
  telegram: boolean;
  push: boolean;
  webhooks: { id: number; name: string }[];
}> {
  const none = { email: false, ntfy: false, telegram: false, push: false, webhooks: [] };
  const session = await getSession();
  if (!session) return none;

  const settings = await getChannelSettings(session.userId);
  if (!settings) return none;
  const working = workingChannels(settings);
  return {
    email: working.includes("email"),
    ntfy: working.includes("ntfy"),
    telegram: working.includes("telegram"),
    push: working.includes("push"),
    webhooks: settings.webhooks.map(({ id, name }) => ({ id, name })),
  };
}

export async function saveTimezoneIfDefaultAction(timezone: string): Promise<void> {
  const session = await getSession();
  if (!session) return;
  if (!timezone || timezone === "UTC" || !isKnownTimezone(timezone)) return;
  const updated = await db
    .update(userSettings)
    .set({ timezone })
    .where(and(eq(userSettings.userId, session.userId), eq(userSettings.timezone, "UTC")))
    .returning({ userId: userSettings.userId });
  if (updated.length > 0) refreshUserReminders(db, session.userId);
}

export type TimezoneMove = { here: string; saved: string };

// Compared by place, so another name for the same zone (Asia/Calcutta) isn't a move
export async function timezoneMoveAction(browserTimezone: string): Promise<TimezoneMove | null> {
  const session = await getSession();
  if (!session || !isKnownTimezone(browserTimezone)) return null;
  const settings = await db.query.userSettings.findFirst({
    columns: { timezone: true },
    where: eq(userSettings.userId, session.userId),
  });
  if (!settings) return null;
  const here = placeName(browserTimezone);
  const saved = placeName(settings.timezone);
  if (!here || !saved || here === saved) return null;
  return { here, saved };
}

export async function switchTimezoneAction(timezone: string): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const result = await saveTimezone(session.userId, timezone);
  if (result.ok) revalidatePath("/");
  return result;
}

export async function setLookAction(look: string): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = z.enum(LOOKS).safeParse(look);
  if (!parsed.success) return { ok: false, error: `Unknown look "${look}"` };
  await db
    .update(userSettings)
    .set({ look: parsed.data })
    .where(eq(userSettings.userId, session.userId));
  await markGuideTaskDone(session.userId, "theme");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function lookPickedAction(): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  await db.update(users).set({ lookPicked: true }).where(eq(users.id, session.userId));
  return { ok: true };
}

export async function setControlSizeAction(size: string): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = z.enum(CONTROL_SIZES).safeParse(size);
  if (!parsed.success) return { ok: false, error: `Unknown size "${size}"` };
  await db
    .update(userSettings)
    .set({ controlSize: parsed.data })
    .where(eq(userSettings.userId, session.userId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveKeybindsAction(input: unknown): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = storedKeybindsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Those keys can't be saved" };
  await db
    .update(userSettings)
    .set({ keybinds: parsed.data })
    .where(eq(userSettings.userId, session.userId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setTickSoundAction(sound: string): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = z.enum(TICK_SOUNDS).safeParse(sound);
  if (!parsed.success) return { ok: false, error: `Unknown sound "${sound}"` };
  await db
    .update(userSettings)
    .set({ tickSound: parsed.data })
    .where(eq(userSettings.userId, session.userId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setTextSizeAction(size: string): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = z.enum(TEXT_SIZES).safeParse(size);
  if (!parsed.success) return { ok: false, error: `Unknown text size "${size}"` };
  await db
    .update(userSettings)
    .set({ textSize: parsed.data })
    .where(eq(userSettings.userId, session.userId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setListBackgroundAction(background: string): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = z.enum(LIST_BACKGROUNDS).safeParse(background);
  if (!parsed.success) return { ok: false, error: `Unknown background "${background}"` };
  await db
    .update(userSettings)
    .set({ listBackground: parsed.data })
    .where(eq(userSettings.userId, session.userId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setPaperStrengthAction(strength: number): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = z.int().min(PAPER_STRENGTH.min).max(PAPER_STRENGTH.max).safeParse(strength);
  if (!parsed.success) return { ok: false, error: `Unknown strength "${strength}"` };
  await db
    .update(userSettings)
    .set({ paperStrength: parsed.data })
    .where(eq(userSettings.userId, session.userId));
  revalidatePath("/", "layout");
  return { ok: true };
}

const BottomBarChange = z
  .strictObject({
    barBucket: z.enum(BAR_BUCKETS),
    barAdd: z.enum(BAR_ADDS),
    barSearch: z.boolean(),
    barCapy: z.boolean(),
  })
  .partial()
  .refine((change) => Object.keys(change).length > 0);

export async function setBottomBarAction(
  change: z.input<typeof BottomBarChange>
): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = BottomBarChange.safeParse(change);
  if (!parsed.success) return { ok: false, error: "Unknown bottom bar setting" };
  await db.update(userSettings).set(parsed.data).where(eq(userSettings.userId, session.userId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setHandAction(hand: string): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = z.enum(HANDS).safeParse(hand);
  if (!parsed.success) return { ok: false, error: `Unknown hand "${hand}"` };
  await db
    .update(userSettings)
    .set({ hand: parsed.data })
    .where(eq(userSettings.userId, session.userId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setLastBucketAction(bucketId: number): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = z.number().int().positive().safeParse(bucketId);
  if (!parsed.success) return { ok: false, error: "Invalid bucket" };
  await db
    .update(userSettings)
    .set({ lastBucketId: parsed.data })
    .where(eq(userSettings.userId, session.userId));
  return { ok: true };
}

export async function setReduceMotionAction(reduce: boolean): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const parsed = z.boolean().safeParse(reduce);
  if (!parsed.success) return { ok: false, error: "Reduce motion is on or off" };
  await db
    .update(userSettings)
    .set({ reduceMotion: parsed.data })
    .where(eq(userSettings.userId, session.userId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function testSmtpAction(
  config: TestEmailConfig
): Promise<ActionResult<{ credits?: number }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const result = await sendTestEmail(session.userId, config);
  if (result.ok) revalidatePath("/");
  return result;
}

export async function sendTestNotificationAction(
  channel: "ntfy" | "telegram" | "push",
  ntfy?: { url: string; topic: string }
): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Unauthorized" };
  const result = await sendTestNotification(session.userId, channel, ntfy);
  if (result.ok) revalidatePath("/");
  return result;
}

export async function dismissDeliveryFailuresAction(
  medium: NotificationMedium,
  webhookId: number | null = null
): Promise<void> {
  const session = await getSession();
  if (!session || !ALL_CHANNELS.includes(medium)) return;
  await dismissChannelFailures(session.userId, medium, webhookId);
  revalidatePath("/");
}
