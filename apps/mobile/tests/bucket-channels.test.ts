import { describe, expect, it } from "vitest";
import type { BucketChannels } from "@heycapy/core/buckets/settings";
import { follow, pickApp, pickChannel } from "@/bucket-settings/channels";

const NOW: BucketChannels = {
  followsTweaks: false,
  medium: ["telegram"],
  webhooks: [1],
  working: ["telegram", "ntfy"],
  apps: [{ id: 1, name: "slack" }],
};

describe("a bucket's own channels", () => {
  it("start from what tweaks picked when it stops following them", () => {
    expect(follow({ ...NOW, followsTweaks: true }, false)).toEqual({
      followsTweaks: false,
      medium: ["telegram"],
      webhooks: [1],
    });
  });

  it("are switched one at a time, the others stay", () => {
    expect(pickChannel(NOW, "ntfy", true).medium).toEqual(["telegram", "ntfy"]);
    expect(pickChannel(NOW, "telegram", true).medium).toEqual(["telegram"]);
    expect(pickChannel(NOW, "telegram", false)).toEqual({
      followsTweaks: false,
      medium: [],
      webhooks: [1],
    });
    expect(pickApp(NOW, 1, false)).toMatchObject({ medium: ["telegram"], webhooks: [] });
  });
});
