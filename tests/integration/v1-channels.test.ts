import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type { ChannelSetup } from "@heycapy/core/reminders/settings";
import { memberChannels } from "@heycapy/core/rules/parse";
import type { Channel } from "@heycapy/core/rules/schemas";
import { GET, PATCH } from "@/app/api/v1/settings/channels/route";
import { POST as addApp } from "@/app/api/v1/settings/channels/apps/route";
import {
  DELETE as removeApp,
  PUT as changeApp,
} from "@/app/api/v1/settings/channels/apps/[id]/route";
import { GET as appSecret } from "@/app/api/v1/settings/channels/apps/[id]/secret/route";
import {
  DELETE as disconnect,
  POST as connect,
} from "@/app/api/v1/settings/channels/telegram/route";
import { POST as test } from "@/app/api/v1/settings/channels/test/route";
import { issueApiToken } from "@/lib/auth/api-tokens";
import { decryptValue } from "@/lib/crypto";
import { db } from "@/lib/db";
import { bucketMembers, userSettings } from "@/lib/db/schema";
import { userWebhooks } from "@/lib/notifications/outgoing-webhooks";
import { patchReminderSettings } from "@/lib/notifications/reminder-settings";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";
import { startNtfyServer, type NtfyServer } from "./ntfy-server";
import { startWebhookReceiver, type WebhookReceiver } from "./webhook-receiver";

const mails = vi.hoisted(() => [] as { options: Record<string, unknown>; to: string }[]);
vi.mock("nodemailer", () => {
  const createTransport = (options: Record<string, unknown>) => ({
    sendMail: async ({ to }: { to: string }) => void mails.push({ options, to }),
  });
  return { default: { createTransport }, createTransport };
});

let ntfy: NtfyServer;
let receiver: WebhookReceiver;
beforeEach(async () => {
  useSchedulerEnvironment(new Date("2026-03-10T12:00:00Z"));
  delete process.env.E2E_TEST_MODE;
  vi.stubEnv("SMTP_HOST", "");
  mails.length = 0;
  ntfy = await startNtfyServer();
  receiver = await startWebhookReceiver();
});
afterEach(async () => {
  delete process.env.E2E_TEST_MODE;
  vi.unstubAllEnvs();
  resetSchedulerEnvironment();
  await Promise.all([ntfy.close(), receiver.close()]);
});

const NOTHING = {
  notificationsEmail: true,
  smtpHost: null,
  emailProvider: null,
  notificationsPush: true,
  ntfyUrl: null,
  ntfyTopic: null,
  notificationsTelegram: false,
  telegramChatId: null,
};

async function phone(settings: Partial<typeof userSettings.$inferInsert> = {}) {
  const userId = await seedUser();
  const store = (values: Partial<typeof userSettings.$inferInsert>) =>
    db.update(userSettings).set(values).where(eq(userSettings.userId, userId)).run();
  store({ ...NOTHING, ...settings });
  const token = issueApiToken(db, userId, "iPhone");
  const call = (method: string, body?: unknown) =>
    new Request("http://localhost/api/v1/settings/channels", {
      method,
      headers: { authorization: `Bearer ${token}` },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  const params = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });
  const read = async (response: Response) => {
    const answer = (await response.json()) as ChannelSetup & { error: string };
    expect(response.status, answer.error).toBe(200);
    return answer;
  };
  const row = () => {
    const found = db.select().from(userSettings).where(eq(userSettings.userId, userId)).get();
    if (!found) throw new Error("no settings");
    return found;
  };
  return {
    userId,
    store,
    row,
    setup: async () => read(await GET(call("GET"))),
    patch: async (body: unknown) => read(await PATCH(call("PATCH", body))),
    refused: async (body: unknown) => {
      const response = await PATCH(call("PATCH", body));
      expect(response.status).toBe(400);
      return ((await response.json()) as { error: string }).error;
    },
    test: async (body: unknown) => {
      const response = await test(call("POST", body));
      return response.status === 204
        ? "sent"
        : ((await response.json()) as { error: string }).error;
    },
    add: (body: unknown) => addApp(call("POST", body)),
    change: (id: number, body: unknown) => changeApp(call("PUT", body), params(id)),
    secret: (id: number | string) => appSecret(call("GET"), params(id)),
    remove: (id: number) => removeApp(call("DELETE"), params(id)),
    connect: () => connect(call("POST")),
    disconnect: async () => read(await disconnect(call("DELETE"))),
    read,
  };
}

const picked = (user: { userId: number }, medium: Channel[] | null) =>
  patchReminderSettings(user.userId, { medium });

describe("setting up a channel from the app", () => {
  it("shows what is set up, and only that a password is saved", async () => {
    const me = await phone({
      smtpPass: "secret",
      smtpHost: "smtp.gmail.com",
      emailProvider: "smtp",
    });
    const setup = await me.setup();
    expect(setup).toMatchObject({
      telegram: { connected: false, on: false },
      ntfy: { ready: false, on: false, topic: "", url: "https://ntfy.sh" },
      email: { ready: true, on: true, passwordSaved: true, server: "smtp.gmail.com" },
      apps: [],
      appsMax: 3,
    });
    expect(JSON.stringify(setup)).not.toContain("secret");
  });

  it("turns ntfy on when its topic is first entered, and sends a test there", async () => {
    const me = await phone({ notificationsPush: false });
    const setup = await me.patch({ ntfy: { topic: " capy ", url: ntfy.url } });
    expect(setup.ntfy).toEqual({ ready: true, on: true, topic: "capy", url: ntfy.url });
    expect(await me.test({ channel: "ntfy" })).toBe("sent");
    expect(ntfy.bodies).toEqual([expect.objectContaining({ topic: "capy" })]);
  });

  it("keeps a channel that is off as it is while its details change", async () => {
    const me = await phone({ ntfyUrl: ntfy.url, ntfyTopic: "capy" });
    expect((await me.patch({ ntfy: { on: false } })).ntfy.on).toBe(false);
    expect((await me.patch({ ntfy: { topic: "capy-2" } })).ntfy).toMatchObject({
      on: false,
      topic: "capy-2",
    });
  });

  it("saves email, keeps the password until a new one comes, and sends a test", async () => {
    const me = await phone();
    const email = { from: "me@example.com", password: "one", server: "localhost", port: 465 };
    expect((await me.patch({ email })).email).toMatchObject({ on: true, ready: true, port: 465 });
    await me.patch({ email: { to: "you@example.com" } });
    expect(decryptValue(me.row().smtpPass ?? "")).toBe("one");

    expect(await me.test({ channel: "email" })).toBe("sent");
    expect(mails).toEqual([
      {
        to: "you@example.com",
        options: expect.objectContaining({
          host: "localhost",
          port: 465,
          auth: { user: "me@example.com", pass: "one" },
        }),
      },
    ]);
  });

  it("sends the test through this server's mail when the person has none of their own", async () => {
    vi.stubEnv("SMTP_HOST", "mail.internal");
    const me = await phone();
    const { email } = await me.setup();
    expect(email).toMatchObject({ ready: true, server: "" });
    expect(await me.test({ channel: "email" })).toBe("sent");
    expect(mails).toMatchObject([{ to: email.account, options: { host: "mail.internal" } }]);
  });

  it("can't turn on what isn't set up", async () => {
    const me = await phone();
    const before = me.row();
    expect(await me.refused({ ntfy: { on: true } })).toBe("enter a topic first");
    expect(await me.refused({ telegram: { on: true } })).toBe("connect telegram first");
    expect(await me.refused({ email: { on: true } })).toBe("set up the mail server first");
    expect(me.row()).toEqual(before);
  });

  it("refuses addresses that can't work and settings that aren't there", async () => {
    const me = await phone();
    const before = me.row();
    expect(await me.refused({ ntfy: { url: "ftp://x" } })).toMatch(/https/);
    vi.stubEnv("HOSTED", "true");
    expect(await me.refused({ ntfy: { url: ntfy.url, topic: "x" } })).toMatch(/private network/);
    expect(await me.refused({ email: { server: "127.0.0.1" } })).toMatch(/private network/);
    for (const patch of [{ email: { to: "nope" } }, { email: { port: 0 } }, { sms: {} }, null]) {
      expect(await me.refused(patch)).toBe("Invalid request");
    }
    expect(me.row()).toEqual(before);
  });
});

describe("which channels are usual", () => {
  const TWO = { telegramChatId: "1", notificationsTelegram: true, ntfyUrl: "https://ntfy.sh" };

  it("follows the switches, back to every channel when all are on", async () => {
    const me = await phone({ ...TWO, ntfyTopic: "capy" });
    const medium = () =>
      (JSON.parse(me.row().notificationDefaults ?? "{}") as { medium?: unknown }).medium ?? null;
    expect((await me.patch({ telegram: { on: false } })).telegram).toMatchObject({
      connected: true,
      on: false,
    });
    expect(medium()).toEqual(["ntfy"]);
    // A bucket that picked telegram itself can still use it
    expect(me.row().notificationsTelegram).toBe(true);
    await me.patch({ telegram: { on: true } });
    expect(medium()).toBeNull();
  });

  it("reaches the buckets that follow tweaks", async () => {
    const me = await phone({ ...TWO, ntfyTopic: "capy" });
    const bucketId = await seedBucket(me.userId);
    const channels = JSON.stringify({ medium: [], webhooks: [], followsTweaks: true });
    db.update(bucketMembers).set({ channels }).where(eq(bucketMembers.bucketId, bucketId)).run();
    await me.patch({ ntfy: { on: false } });
    const member = db
      .select()
      .from(bucketMembers)
      .where(eq(bucketMembers.bucketId, bucketId))
      .get();
    expect(memberChannels(member?.channels).medium).toEqual(["telegram"]);
  });

  it("adds a newly set up channel to the ones that were picked", async () => {
    const me = await phone(TWO);
    await picked(me, []);
    expect((await me.setup()).telegram.on).toBe(false);
    const setup = await me.patch({ ntfy: { topic: "capy" } });
    expect([setup.telegram.on, setup.ntfy.on]).toEqual([false, true]);
  });

  it("leaves a pick alone when only details change", async () => {
    const me = await phone(TWO);
    await picked(me, ["telegram"]);
    await me.patch({ email: { to: "you@example.com" } });
    expect(me.row().notificationDefaults).toContain('"medium":["telegram"]');
  });
});

describe("telegram", () => {
  it("gives a link to connect, and disconnects", async () => {
    process.env.E2E_TEST_MODE = "1";
    const me = await phone({ telegramChatId: "1", notificationsTelegram: true });
    const { url } = (await (await me.connect()).json()) as { url: string };
    expect(url).toMatch(/^https:\/\/t\.me\/heycapy_test_bot\?start=/);
    expect((await me.disconnect()).telegram).toMatchObject({ connected: false, on: false });
    expect(await me.test({ channel: "telegram" })).toBe("connect telegram first");
  });
});

describe("other apps", () => {
  const home = () => ({ name: "home", url: receiver.url, isDefault: true });

  it("are added, changed, tested and removed", async () => {
    const me = await phone();
    const { apps } = await me.read(await me.add(home()));
    expect(apps).toEqual([
      { id: expect.any(Number), name: "home", url: receiver.url, chat: null, on: true },
    ]);
    const [{ id }] = apps;
    expect(await me.test({ app: id })).toBe("sent");
    expect(receiver.received).toHaveLength(1);
    const changed = await me.read(
      await me.change(id, { ...home(), name: "house", isDefault: false })
    );
    expect(changed.apps).toMatchObject([{ id, name: "house", on: false }]);
    expect((await me.read(await me.remove(id))).apps).toEqual([]);
  });

  it("are only the person's own", async () => {
    const [me, other] = [await phone(), await phone()];
    const { apps } = await me.read(await me.add(home()));
    const [{ id }] = apps;
    expect((await other.change(id, home())).status).toBe(400);
    expect(await other.test({ app: id })).toBe("save the webhook first");
    await other.remove(id);
    expect((await me.setup()).apps).toHaveLength(1);
    expect((await other.setup()).apps).toEqual([]);
  });

  it("give their secret to their owner only, and never with the rest", async () => {
    const [me, other] = [await phone(), await phone()];
    const { apps } = await me.read(await me.add(home()));
    const [{ id }] = apps;
    const [{ secret }] = await userWebhooks(me.userId);
    const answer = await me.secret(id);
    expect(await answer.json()).toEqual({ secret });
    expect(answer.headers.get("cache-control")).toBe("no-store");
    expect(JSON.stringify(await me.setup())).not.toContain(secret);
    expect((await other.secret(id)).status).toBe(404);
    expect((await me.secret("nope")).status).toBe(400);
  });

  it("say what is wrong with them", async () => {
    const me = await phone();
    const refusal = async (body: unknown) =>
      ((await (await me.add(body)).json()) as { error: string }).error;
    expect(await refusal({ ...home(), url: "nope" })).toBe("url is not valid");
    await me.add(home());
    expect(await refusal(home())).toMatch(/already/);
    expect(await refusal({ name: "x" })).toBe("Invalid request");
  });
});

it("needs a valid sign-in", async () => {
  const anonymous = () =>
    new Request("http://localhost/x", {
      method: "POST",
      headers: { authorization: "Bearer nope" },
      body: "{}",
    });
  const context = { params: Promise.resolve({ id: "1" }) };
  const answers = await Promise.all([
    GET(anonymous()),
    PATCH(anonymous()),
    test(anonymous()),
    connect(anonymous()),
    disconnect(anonymous()),
    addApp(anonymous()),
    appSecret(anonymous(), context),
    changeApp(anonymous(), context),
    removeApp(anonymous(), context),
  ]);
  expect(answers.map(({ status }) => status)).toEqual(Array(9).fill(401));
});
