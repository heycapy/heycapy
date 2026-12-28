import type { BucketChannels, BucketChannelsPatch } from "@heycapy/core/buckets/settings";
import type { Channel } from "@heycapy/core/rules/schemas";

const toggled = <T>(picked: T[], one: T, on: boolean): T[] =>
  on ? [...picked.filter((each) => each !== one), one] : picked.filter((each) => each !== one);

const picks = ({ medium, webhooks }: BucketChannels) => ({ medium, webhooks });

export const follow = (now: BucketChannels, followsTweaks: boolean): BucketChannelsPatch => ({
  ...picks(now),
  followsTweaks,
});

export const pickChannel = (
  now: BucketChannels,
  channel: Channel,
  on: boolean
): BucketChannelsPatch => ({
  ...picks(now),
  medium: toggled(now.medium, channel, on),
  followsTweaks: false,
});

export const pickApp = (now: BucketChannels, id: number, on: boolean): BucketChannelsPatch => ({
  ...picks(now),
  webhooks: toggled(now.webhooks, id, on),
  followsTweaks: false,
});
