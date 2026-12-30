import { useState } from "react";
import { Share } from "react-native";
import { getRandomBytes } from "expo-crypto";
import type { ChannelSetup } from "@heycapy/core/reminders/settings";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import { FormRow } from "@/item-form/FormRow";
import { channelCalls } from "../reminder-channels/api";
import { useLoadedChannels } from "../reminder-channels/ChannelsProvider";
import {
  ADDRESS_MAX_LENGTH,
  CHANNEL_NOTES,
  TOPIC_LENGTH,
  TOPIC_MAX_LENGTH,
} from "../reminder-channels/constants";
import { SaveOrTest } from "../reminder-channels/SaveOrTest";
import { topicFrom } from "../reminder-channels/setup";
import { Rows } from "../Rows";
import { SwitchRow } from "../SwitchRow";

export function NtfyPage() {
  const { setup } = useLoadedChannels();
  return setup ? <NtfyForm ntfy={setup.ntfy} /> : null;
}

function NtfyForm({ ntfy }: { ntfy: ChannelSetup["ntfy"] }) {
  const { save, turn } = useLoadedChannels();
  const [topic, setTopic] = useState(ntfy.topic);
  const [url, setUrl] = useState(ntfy.url);
  const changed = topic.trim() !== ntfy.topic || url.trim() !== ntfy.url;
  return (
    <>
      <Text color="mutedForeground">{CHANNEL_NOTES.ntfy}</Text>
      {ntfy.ready && (
        <Rows>
          <SwitchRow
            label="send reminders here"
            on={ntfy.on}
            onChange={(on) => void turn({ ntfy: { on } })}
          />
        </Rows>
      )}
      <FormRow label="topic">
        <TextField
          label="topic"
          value={topic}
          onChangeText={setTopic}
          maxLength={TOPIC_MAX_LENGTH}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
        />
      </FormRow>
      <FormRow label="server">
        <TextField
          label="server"
          value={url}
          onChangeText={setUrl}
          maxLength={ADDRESS_MAX_LENGTH}
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
        />
      </FormRow>
      <SaveOrTest
        changed={changed}
        onSave={() => save(channelCalls.change({ ntfy: { topic, url } }))}
        target={ntfy.ready ? { channel: "ntfy" } : undefined}
      >
        {topic.trim() === "" ? (
          <TextButton
            label="make a topic for me"
            onPress={() => setTopic(topicFrom(getRandomBytes(TOPIC_LENGTH)))}
          />
        ) : (
          !changed && (
            <TextButton
              label="share topic"
              tone="quiet"
              onPress={() => void Share.share({ message: ntfy.topic }).catch(() => undefined)}
            />
          )
        )}
      </SaveOrTest>
    </>
  );
}
