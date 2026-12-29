import { useState } from "react";
import { Alert, Pressable, StyleSheet } from "react-native";
import { Text } from "@/components/Text";
import { useServerCall } from "@/server/useServerCall";
import { NOT_REPORTED, REPORT_TEXT, REPORT_TITLE } from "./constants";
import { reportCall } from "./report-call";

const LABELS = { ready: "report", sending: "reporting", sent: "reported, thank you" };

export function ReportAnswer({ question, answer }: { question: string; answer: string }) {
  const call = useServerCall();
  const [state, setState] = useState<keyof typeof LABELS>("ready");

  async function report() {
    setState("sending");
    const result = await call(reportCall(question, answer));
    setState(result.ok ? "sent" : "ready");
    if (!result.ok) Alert.alert(NOT_REPORTED, result.error);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={state === "ready" ? "report this answer" : LABELS[state]}
      accessibilityState={{ disabled: state !== "ready" }}
      accessibilityLiveRegion="polite"
      disabled={state !== "ready"}
      hitSlop={{ top: 6, bottom: 12, right: 24 }}
      onPress={() =>
        Alert.alert(REPORT_TITLE, REPORT_TEXT, [
          { text: "cancel", style: "cancel" },
          { text: "report", onPress: () => void report() },
        ])
      }
      style={({ pressed }) => [styles.report, pressed && styles.pressed]}
    >
      <Text size="small" color="mutedForeground">
        {LABELS[state]}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  report: { alignSelf: "flex-start", minHeight: 26, justifyContent: "center" },
  pressed: { opacity: 0.6 },
});
