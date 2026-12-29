import { Linking, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { SPACE } from "@/theme/constants";
import { ALARMS_BLOCKED, ALARMS_UNASKED, ALARMS_UNSUPPORTED, NOTIFIES_INSTEAD } from "./constants";
import { useReminders } from "./RemindersProvider";

const REASONS = {
  unasked: ALARMS_UNASKED,
  denied: ALARMS_BLOCKED,
  unsupported: ALARMS_UNSUPPORTED,
};

// Why an urgent item won't ring on this phone
export function UrgentNote() {
  const { alarms, choice, allowed, allowAlarms } = useReminders();
  if (!alarms || alarms === "allowed") return null;
  const notifies = choice === "on" && allowed;
  return (
    <View style={styles.note}>
      <Text size="small" color="mutedForeground">
        {REASONS[alarms]}
        {notifies && alarms !== "unasked" && `, ${NOTIFIES_INSTEAD}`}
      </Text>
      {alarms === "unasked" && (
        <TextButton label="allow alarms" onPress={() => void allowAlarms()} />
      )}
      {alarms === "denied" && (
        <TextButton label="open the phone's settings" onPress={() => void Linking.openSettings()} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ note: { alignItems: "flex-start", gap: SPACE.small } });
