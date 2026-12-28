import { eq } from "drizzle-orm";
import type { ChannelSetup, ChannelSetupPatch } from "@heycapy/core/reminders/settings";
import type { Channel, NotificationDefaults } from "@heycapy/core/rules/schemas";
import { MAX_OUTGOING_WEBHOOKS, NTFY_DEFAULT_URL } from "@/constants";
import { parseNotificationDefaults } from "@/lib/buckets/follow";
import { encryptValue } from "@/lib/crypto";
import { db } from "@/lib/db";
import { users, userSettings } from "@/lib/db/schema";
import { errorMessage } from "@/lib/errors";
import type { ActionResult } from "@/types/result";
import { getChannelSettings, workingChannels, type ChannelSettings } from "./channels";
import { applyNotificationDefaults } from "./defaults";
import { userWebhooks } from "./outgoing-webhooks";
import { publicAddress } from "./public-address";
import { chatWebhookApp } from "./webhook-app";

type Settings = typeof userSettings.$inferSelect;
type SetUp = ActionResult<{ setup: ChannelSetup }>;

const NOT_FOUND = { ok: false, error: "Settings not found" } as const;
const NOT_READY: Record<Channel, string> = {
  telegram: "connect telegram first",
  push: "turn it on in a browser first",
  ntfy: "enter a topic first",
  email: "set up the mail server first",
};

// Set up apart from being switched off, unlike a working channel
const isReady = (settings: ChannelSettings, channel: Channel) =>
  workingChannels({
    ...settings,
    notificationsEmail: true,
    notificationsPush: true,
    notificationsTelegram: true,
  }).includes(channel);

export async function getChannelSetup(userId: number): Promise<SetUp> {
  const settings = await getChannelSettings(userId);
  const user = await db.query.users.findFirst({
    columns: { email: true },
    where: eq(users.id, userId),
  });
  if (!settings || !user) return NOT_FOUND;

  const { medium } = parseNotificationDefaults(settings.notificationDefaults);
  const working = workingChannels(settings);
  const on = (channel: Channel) =>
    working.includes(channel) && (!medium || medium.includes(channel));
  const webhooks = await userWebhooks(userId);
  return {
    ok: true,
    setup: {
      telegram: {
        available: !!process.env.TELEGRAM_BOT_TOKEN,
        connected: !!settings.telegramChatId,
        on: on("telegram"),
      },
      push: { available: settings.hasPushDevice, on: on("push") },
      ntfy: {
        ready: isReady(settings, "ntfy"),
        on: on("ntfy"),
        url: settings.ntfyUrl ?? NTFY_DEFAULT_URL,
        topic: settings.ntfyTopic ?? "",
      },
      email: {
        ready: isReady(settings, "email"),
        on: on("email"),
        from: settings.smtpUser ?? "",
        passwordSaved: !!settings.smtpPass,
        to: settings.notificationEmailTo ?? "",
        server: settings.smtpHost ?? "",
        port: settings.smtpPort,
        account: user.email,
      },
      apps: webhooks.map(({ id, name, url, isDefault }) => ({
        id,
        name,
        url,
        chat: chatWebhookApp(url),
        on: isDefault,
      })),
      appsMax: MAX_OUTGOING_WEBHOOKS,
    },
  };
}

async function addressError(
  { ntfy, email }: ChannelSetupPatch,
  saved: Settings
): Promise<string | null> {
  const hosts: string[] = [];
  if (ntfy?.url && ntfy.url !== saved.ntfyUrl) {
    const url = URL.canParse(ntfy.url) ? new URL(ntfy.url) : null;
    if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) {
      return "the server address must start with https://";
    }
    hosts.push(url.hostname);
  }
  if (email?.server && email.server !== saved.smtpHost) hosts.push(email.server);
  try {
    for (const host of hosts) await publicAddress(host);
  } catch (err) {
    return errorMessage(err);
  }
  return null;
}

function columnsOf({ telegram, ntfy, email }: ChannelSetupPatch): Partial<Settings> {
  return {
    ...(telegram?.on && { notificationsTelegram: true }),
    ...(ntfy?.on && { notificationsPush: true }),
    ...(ntfy?.url !== undefined && { ntfyUrl: ntfy.url || NTFY_DEFAULT_URL }),
    ...(ntfy?.topic !== undefined && { ntfyTopic: ntfy.topic || null }),
    ...(email?.on && { notificationsEmail: true }),
    ...(email?.from !== undefined && {
      smtpUser: email.from || null,
      smtpFrom: email.from || null,
    }),
    ...(email?.password && { smtpPass: encryptValue(email.password) }),
    ...(email?.to !== undefined && { notificationEmailTo: email.to || null }),
    ...(email?.server !== undefined && {
      smtpHost: email.server || null,
      emailProvider: email.server ? "smtp" : null,
    }),
    ...(email?.port !== undefined && { smtpPort: email.port }),
  };
}

// With all of them picked it is "every channel" again, so one set up later joins in
function pickedAfter(
  medium: NotificationDefaults["medium"],
  working: Channel[],
  switched: Partial<Record<Channel, boolean>>
): NotificationDefaults["medium"] {
  if (Object.keys(switched).length === 0) return medium;
  const before = medium ?? working.filter((channel) => switched[channel] !== true);
  const next = [
    ...before.filter((channel) => switched[channel] !== false),
    ...(Object.keys(switched) as Channel[]).filter(
      (channel) => switched[channel] && !before.includes(channel)
    ),
  ];
  return working.every((channel) => next.includes(channel)) ? null : next;
}

// Switching one off only takes it out of the usual channels: a bucket that picked it keeps it
export async function patchChannelSetup(userId: number, patch: ChannelSetupPatch): Promise<SetUp> {
  const saved = await getChannelSettings(userId);
  if (!saved) return NOT_FOUND;
  const error = await addressError(patch, saved);
  if (error) return { ok: false, error };

  const refused = db.transaction((tx) => {
    const mine = eq(userSettings.userId, userId);
    const row = tx.select().from(userSettings).where(mine).get();
    if (!row) return NOT_FOUND.error;
    const before = { ...saved, ...row };
    // Topic typed or mail server entered for the first time: it was set up to be used
    const switched: Partial<Record<Channel, boolean>> = {};
    for (const channel of ["telegram", "push", "ntfy", "email"] as const) {
      const asked = patch[channel]?.on;
      if (asked !== undefined) switched[channel] = asked;
      else if (
        patch[channel] &&
        !isReady(before, channel) &&
        isReady({ ...before, ...columnsOf(patch) }, channel)
      ) {
        switched[channel] = true;
      }
    }
    const columns = columnsOf({
      ...patch,
      ...(switched.ntfy && { ntfy: { ...patch.ntfy, on: true } }),
      ...(switched.email && { email: { ...patch.email, on: true } }),
    });
    const after = { ...before, ...columns };
    const working = workingChannels(after) as Channel[];
    for (const channel of Object.keys(switched) as Channel[]) {
      if (switched[channel] && !working.includes(channel)) return NOT_READY[channel];
    }
    const defaults = parseNotificationDefaults(row.notificationDefaults);
    tx.update(userSettings)
      .set({
        ...columns,
        notificationDefaults: JSON.stringify({
          ...defaults,
          medium: pickedAfter(defaults.medium, working, switched),
        } satisfies NotificationDefaults),
        updatedAt: new Date(),
      })
      .where(mine)
      .run();
    return null;
  });
  if (refused) return { ok: false, error: refused };

  await applyNotificationDefaults(userId);
  return getChannelSetup(userId);
}
