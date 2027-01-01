import { describe, expect, it } from "vitest";
import type { ChannelSetup } from "@heycapy/core/reminders/settings";
import { pageBefore } from "@/settings/pages-order";
import {
  appPlace,
  channelSummary,
  emailDraft,
  emailPatch,
  isEmailChanged,
  topicFrom,
  withSwitches,
} from "@/settings/reminder-channels/setup";

const EMAIL = {
  ready: false,
  on: false,
  from: "",
  passwordSaved: false,
  to: "",
  server: "",
  port: null,
  account: "me@example.com",
};
const SETUP: ChannelSetup = {
  telegram: { available: true, connected: false, on: false },
  push: { available: false, on: false },
  ntfy: { ready: false, on: false, url: "https://ntfy.sh", topic: "" },
  email: EMAIL,
  apps: [],
  appsMax: 3,
};
const app = {
  id: 1,
  name: "home",
  url: "https://home.example.com:8123/hook",
  chat: null,
  on: true,
};

describe("what the channels page says about each channel", () => {
  it("is what to do first, then whether it's on", () => {
    expect(channelSummary(SETUP)).toEqual({
      telegram: "connect",
      ntfy: "set up",
      email: "set up",
      "other apps": "add",
    });
    expect(
      channelSummary({
        ...SETUP,
        telegram: { available: true, connected: true, on: true },
        ntfy: { ...SETUP.ntfy, ready: true },
        apps: [app],
      })
    ).toEqual({ telegram: "on", ntfy: "off", email: "set up", "other apps": "1" });
  });

  it("follows a switch right away, and nothing else", () => {
    const next = withSwitches(SETUP, { telegram: { on: true }, ntfy: { topic: "x" } });
    expect(next).toEqual({ ...SETUP, telegram: { ...SETUP.telegram, on: true } });
  });
});

describe("the email form", () => {
  it("starts with gmail's server, which alone is nothing to save", () => {
    const draft = emailDraft(EMAIL);
    expect(draft).toMatchObject({ server: "smtp.gmail.com", port: "587" });
    expect(isEmailChanged(EMAIL, draft)).toBe(false);
    expect(isEmailChanged(EMAIL, { ...draft, from: "me@gmail.com" })).toBe(true);
  });

  it("sends a password only when one was typed", () => {
    const draft = { ...emailDraft(EMAIL), from: "me@gmail.com", port: "465" };
    expect(emailPatch(draft)).toEqual({
      from: "me@gmail.com",
      to: "",
      server: "smtp.gmail.com",
      port: 465,
    });
    expect(emailPatch({ ...draft, password: "abcd" })).toMatchObject({ password: "abcd" });
  });
});

it("makes up a topic from letters and numbers only", () => {
  expect(topicFrom(new Uint8Array([0, 25, 26, 31, 32, 255]))).toBe("heycapy-az27a7");
});

it("says where an app is without the secret part of its address", () => {
  expect(appPlace(app)).toBe("home.example.com");
  expect(appPlace({ ...app, chat: "discord" })).toBe("discord");
});

it("goes back from an app to the apps, and from a channel to the channels, then reminders", () => {
  expect(pageBefore("app")).toBe("other apps");
  expect(pageBefore("telegram")).toBe("also remind me by");
  expect(pageBefore("also remind me by")).toBe("reminders");
  expect(pageBefore("reminders")).toBeUndefined();
});
