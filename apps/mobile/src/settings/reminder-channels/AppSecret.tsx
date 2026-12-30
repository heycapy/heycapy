import { useEffect, useState } from "react";
import { setStringAsync } from "expo-clipboard";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useServerCall } from "@/server/useServerCall";
import { channelCalls } from "./api";
import { CHANNEL_NOTES, COPIED_MS, NOT_COPIED } from "./constants";

type Step = "ready" | "busy" | "copied";

const LABELS: Record<Step, string> = {
  ready: "copy secret",
  busy: "copying",
  copied: "copied",
};

export function AppSecret({ app }: { app: number }) {
  const call = useServerCall();
  const [step, setStep] = useState<Step>("ready");

  useEffect(() => {
    if (step !== "copied") return;
    const timer = setTimeout(() => setStep("ready"), COPIED_MS);
    return () => clearTimeout(timer);
  }, [step]);

  async function copy() {
    setStep("busy");
    const result = await call(channelCalls.appSecret(app));
    const problem = result.ok
      ? await setStringAsync(result.value.secret, { android: { isSensitive: true } }).then(
          () => undefined,
          () => "try again"
        )
      : result.error;
    setStep(problem ? "ready" : "copied");
    if (problem) Alert.alert(NOT_COPIED, problem);
  }

  return (
    <View style={styles.secret}>
      <Text size="small" color="mutedForeground">
        {CHANNEL_NOTES.secret}
      </Text>
      <TextButton
        label={LABELS[step]}
        tone="quiet"
        disabled={step === "busy"}
        onPress={() => void copy()}
      />
    </View>
  );
}

const styles = StyleSheet.create({ secret: { alignItems: "flex-start", gap: 4 } });
