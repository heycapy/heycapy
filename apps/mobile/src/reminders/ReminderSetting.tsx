import { Linking, StyleSheet, View } from "react-native";
import { Chip } from "@/components/Chip";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useLookParts } from "@/looks/LookProvider";
import { SPACE } from "@/theme/constants";
import { REMINDERS_BLOCKED, REMINDERS_FAILED } from "./constants";
import { useReminders } from "./RemindersProvider";

export function ReminderSetting() {
  const { sectionCase } = useLookParts();
  const { choice, allowed, failed, turnOn, turnOff } = useReminders();
  const on = choice === "on";
  return (
    <View style={styles.section}>
      <Text strong size="small" style={{ textTransform: sectionCase }}>
        reminders on this phone
      </Text>
      <View accessibilityRole="radiogroup" style={styles.options}>
        <Chip
          role="radio"
          label="on"
          selected={on}
          onPress={() => void turnOn()}
          style={styles.option}
        />
        <Chip role="radio" label="off" selected={!on} onPress={turnOff} style={styles.option} />
      </View>
      {on && allowed === false && (
        <>
          <Text accessibilityRole="alert" size="small" color="destructive">
            {REMINDERS_BLOCKED}
          </Text>
          <TextButton
            label="open the phone's settings"
            onPress={() => void Linking.openSettings()}
          />
        </>
      )}
      {failed && (
        <Text accessibilityRole="alert" size="small" color="destructive">
          {REMINDERS_FAILED}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { alignSelf: "stretch", gap: SPACE.small },
  options: { flexDirection: "row", gap: SPACE.small },
  option: { flex: 1 },
});
