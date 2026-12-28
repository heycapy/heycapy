import type { ChannelApp, ChannelSetup, ChannelSetupPatch } from "@heycapy/core/reminders/settings";
import { GMAIL } from "./constants";

const onOff = (on: boolean) => (on ? "on" : "off");

export function channelSummary({ telegram, ntfy, email, apps }: ChannelSetup) {
  return {
    telegram: telegram.connected ? onOff(telegram.on) : "connect",
    ntfy: ntfy.ready ? onOff(ntfy.on) : "set up",
    email: email.ready ? onOff(email.on) : "set up",
    "other apps": apps.length > 0 ? String(apps.length) : "add",
  };
}

// What a switch shows until the server has answered
export function withSwitches(setup: ChannelSetup, patch: ChannelSetupPatch): ChannelSetup {
  const next = { ...setup };
  if (patch.telegram) next.telegram = { ...setup.telegram, on: patch.telegram.on };
  if (patch.push) next.push = { ...setup.push, on: patch.push.on };
  if (patch.ntfy?.on !== undefined) next.ntfy = { ...setup.ntfy, on: patch.ntfy.on };
  if (patch.email?.on !== undefined) next.email = { ...setup.email, on: patch.email.on };
  return next;
}

export type EmailDraft = {
  from: string;
  password: string;
  to: string;
  server: string;
  port: string;
};

export const emailDraft = ({ from, to, server, port }: ChannelSetup["email"]): EmailDraft => ({
  from,
  password: "",
  to,
  server: server || GMAIL.server,
  port: String(port ?? GMAIL.port),
});

export function isEmailChanged(email: ChannelSetup["email"], draft: EmailDraft): boolean {
  const saved = emailDraft(email);
  return (Object.keys(saved) as (keyof EmailDraft)[]).some(
    (key) => draft[key].trim() !== saved[key]
  );
}

// The password is left out unless a new one was typed, the saved one stays then
export function emailPatch({ from, password, to, server, port }: EmailDraft) {
  return {
    from,
    ...(password !== "" && { password }),
    to: to.trim(),
    server,
    port: Number(port) || GMAIL.port,
  } satisfies ChannelSetupPatch["email"];
}

const TOPIC_LETTERS = "abcdefghijklmnopqrstuvwxyz234567";

// Anyone who knows a topic can read it, so it has to be one nobody can guess
export const topicFrom = (random: Uint8Array): string =>
  `heycapy-${Array.from(random, (byte) => TOPIC_LETTERS[byte % TOPIC_LETTERS.length]).join("")}`;

export function appPlace({ chat, url }: ChannelApp): string {
  if (chat) return chat;
  return /^https?:\/\/(?:[^/?#]*@)?([^/?#:]+)/i.exec(url)?.[1] ?? url;
}
