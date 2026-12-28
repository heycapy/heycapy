import { expect, it } from "vitest";
import type { Channel } from "@heycapy/core/rules/schemas";
import { channelOn, toggleChannel } from "@/settings/channels";

const working: Channel[] = ["email", "telegram"];

it("shows every channel as on until some are picked", () => {
  expect(working.map((each) => channelOn(null, each))).toEqual([true, true]);
  expect(working.map((each) => channelOn(["email"], each))).toEqual([true, false]);
});

it("turns one off and on again, back to every channel", () => {
  const one = toggleChannel(null, working, "email");
  expect(one).toEqual(["telegram"]);
  expect(toggleChannel(one, working, "telegram")).toEqual([]);
  expect(toggleChannel(one, working, "email")).toBeNull();
});

it("keeps a picked channel that isn't set up right now", () => {
  expect(toggleChannel(["ntfy", "email"], working, "email")).toEqual(["ntfy"]);
});
