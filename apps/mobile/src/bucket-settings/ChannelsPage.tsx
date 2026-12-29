import { useState } from "react";
import { BucketChannels, type BucketChannelsPatch } from "@heycapy/core/buckets/settings";
import { Loading } from "@/components/Loading";
import { Text } from "@/components/Text";
import type { ServerCall } from "@/server/useServerCall";
import { LoadProblem } from "@/settings/LoadProblem";
import { Rows } from "@/settings/Rows";
import { SwitchRow } from "@/settings/SwitchRow";
import { useSavedChanges } from "@/settings/useSavedChanges";
import { follow, pickApp, pickChannel } from "./channels";
import { CHANNEL_NAMES, CHANNELS_NOTE, NO_CHANNELS, SAME_AS_TWEAKS } from "./constants";
import { useLoaded } from "./useLoaded";

export function ChannelsPage({ bucketId }: { bucketId: number }) {
  const path = `buckets/${bucketId}/channels`;
  const [load] = useState<ServerCall<BucketChannels>>({
    path,
    method: "GET",
    answer: BucketChannels,
  });
  const { value, error, retry } = useLoaded(load);
  const { changed, change } = useSavedChanges<BucketChannelsPatch>(path, retry);
  const now = value && { ...value, ...changed };
  const nothing = now?.working.length === 0 && now.apps.length === 0;

  return (
    <>
      <Text color="mutedForeground">{nothing ? NO_CHANNELS : CHANNELS_NOTE}</Text>
      {!value && !error && <Loading />}
      {error && <LoadProblem error={error} onRetry={retry} />}
      {now && !nothing && (
        <Rows>
          <SwitchRow
            label={SAME_AS_TWEAKS}
            on={now.followsTweaks}
            onChange={(on) => change(follow(now, on))}
          />
          {!now.followsTweaks &&
            now.working.map((channel) => (
              <SwitchRow
                key={channel}
                label={CHANNEL_NAMES[channel]}
                on={now.medium.includes(channel)}
                onChange={(on) => change(pickChannel(now, channel, on))}
              />
            ))}
          {!now.followsTweaks &&
            now.apps.map(({ id, name }) => (
              <SwitchRow
                key={id}
                label={name}
                on={now.webhooks.includes(id)}
                onChange={(on) => change(pickApp(now, id, on))}
              />
            ))}
        </Rows>
      )}
    </>
  );
}
