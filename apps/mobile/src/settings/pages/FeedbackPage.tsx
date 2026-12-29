import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { FEEDBACK_MAX_LENGTH } from "@heycapy/core/feedback";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import { useServerCall } from "@/server/useServerCall";
import { SPACE } from "@/theme/constants";
import { FEEDBACK_NOTE, FEEDBACK_SENT } from "../constants";
import { feedbackCall } from "../feedback";

export function FeedbackPage() {
  const call = useServerCall();
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function send() {
    setError(undefined);
    setSending(true);
    const result = await call(feedbackCall(message.trim()));
    setSending(false);
    if (result.ok) setSent(true);
    else setError(result.error);
  }

  if (sent) return <Text accessibilityLiveRegion="polite">{FEEDBACK_SENT}</Text>;
  return (
    <View style={styles.page}>
      <Text color="mutedForeground">{FEEDBACK_NOTE}</Text>
      <TextField
        label="feedback"
        placeholder="say something..."
        value={message}
        multiline
        maxLength={FEEDBACK_MAX_LENGTH}
        editable={!sending}
        onChangeText={setMessage}
        style={styles.message}
      />
      {error && (
        <Text size="small" color="destructive" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <View style={styles.send}>
        <TextButton
          label={sending ? "sending" : "send"}
          disabled={sending || message.trim() === ""}
          onPress={() => void send()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: SPACE.small },
  message: { minHeight: 132 },
  send: { alignItems: "flex-end" },
});
