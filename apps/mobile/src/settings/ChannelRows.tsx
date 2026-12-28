import { StyleSheet, View } from "react-native";
import type { Channel } from "@heycapy/core/rules/schemas";
import { Text } from "@/components/Text";
import { channelOn, toggleChannel, type PickedChannels } from "./channels";
import { CHANNEL_NAMES, NO_CHANNELS } from "./constants";
import { Rows } from "./Rows";
import { SwitchRow } from "./SwitchRow";

type ChannelRowsProps = {
  picked: PickedChannels;
  working: Channel[];
  onChange: (picked: PickedChannels) => void;
};

export function ChannelRows({ picked, working, onChange }: ChannelRowsProps) {
  return (
    <View style={styles.channels}>
      <Text accessibilityRole="header" size="small" color="mutedForeground">
        also send to
      </Text>
      {working.length === 0 ? (
        <Text size="small" color="mutedForeground">
          {NO_CHANNELS}
        </Text>
      ) : (
        <Rows>
          {working.map((channel) => (
            <SwitchRow
              key={channel}
              label={CHANNEL_NAMES[channel]}
              on={channelOn(picked, channel)}
              onChange={() => onChange(toggleChannel(picked, working, channel))}
            />
          ))}
        </Rows>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ channels: { gap: 4 } });
