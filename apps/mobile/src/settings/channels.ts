import type { Channel } from "@heycapy/core/rules/schemas";

// null for every channel that is set up
export type PickedChannels = Channel[] | null;

export const channelOn = (picked: PickedChannels, channel: Channel) =>
  picked === null || picked.includes(channel);

// With all of them on it is "every channel" again, so one set up later joins in
export function toggleChannel(
  picked: PickedChannels,
  working: Channel[],
  channel: Channel
): PickedChannels {
  const before = picked ?? working;
  const next = before.includes(channel)
    ? before.filter((each) => each !== channel)
    : [...before, channel];
  return working.every((each) => next.includes(each)) ? null : next;
}
