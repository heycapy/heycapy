import { useEffect, useEffectEvent, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { channelCalls } from "../reminder-channels/api";
import { useLoadedChannels } from "../reminder-channels/ChannelsProvider";
import { CHANNEL_NOTES, CONNECTED_CHECK_MS } from "../reminder-channels/constants";
import { SaveOrTest } from "../reminder-channels/SaveOrTest";
import { ROW } from "../row";
import { Rows } from "../Rows";
import { SwitchRow } from "../SwitchRow";

export function TelegramPage() {
  const { setup, reload, save, turn, telegramLink } = useLoadedChannels();
  const [opening, setOpening] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<string>();
  const connected = setup?.telegram.connected ?? false;

  useEffect(() => {
    if (!waiting || connected) return;
    const timer = setInterval(() => void reload(), CONNECTED_CHECK_MS);
    return () => clearInterval(timer);
  }, [waiting, connected, reload]);

  // Connecting it here means wanting reminders there, also when other channels were picked before
  const turnOn = useEffectEvent(() => {
    if (setup && !setup.telegram.on) void turn({ telegram: { on: true } });
  });
  useEffect(() => {
    if (waiting && connected) turnOn();
  }, [waiting, connected]);

  async function open() {
    setOpening(true);
    setError(undefined);
    const link = await telegramLink();
    setOpening(false);
    if (!link.ok) return setError(link.error);
    setWaiting(true);
    await Linking.openURL(link.value.url).catch((problem: unknown) => setError(String(problem)));
  }

  async function disconnect() {
    setWaiting(false);
    setError(await save(channelCalls.disconnectTelegram));
  }

  if (!setup) return null;
  const problem = error && (
    <Text size="small" color="destructive" accessibilityLiveRegion="polite">
      {error}
    </Text>
  );
  if (!connected) {
    return (
      <View style={styles.connect}>
        <Text color="mutedForeground">{CHANNEL_NOTES.telegram}</Text>
        <TextButton
          label={opening ? "opening" : "open telegram"}
          disabled={opening}
          onPress={() => void open()}
        />
        <Text size="small" color="mutedForeground">
          {CHANNEL_NOTES.start}
        </Text>
        {problem}
      </View>
    );
  }
  return (
    <>
      <Rows>
        <SwitchRow
          label="send reminders here"
          on={setup.telegram.on}
          onChange={(on) => void turn({ telegram: { on } })}
        />
      </Rows>
      <SaveOrTest target={{ channel: "telegram" }} />
      <Pressable
        accessibilityRole="button"
        onPress={() => void disconnect()}
        style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
      >
        <Text color="destructive">disconnect</Text>
      </Pressable>
      {problem}
    </>
  );
}

const styles = StyleSheet.create({ connect: { alignItems: "flex-start", gap: 12 } });
