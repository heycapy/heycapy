import { Linking, StyleSheet, View } from "react-native";
import { Group } from "@/components/Group";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { REMINDERS_BLOCKED, REMINDERS_FAILED } from "@/reminders/constants";
import { useReminders } from "@/reminders/RemindersProvider";
import { SPACE } from "@/theme/constants";
import { SwitchRow } from "../SwitchRow";

export function RemindersPage() {
  const { choice, allowed, failed, turnOn, turnOff } = useReminders();
  const on = choice === "on";
  return (
    <>
      <Group>
        <SwitchRow
          label="on this phone"
          on={on}
          onChange={(next) => (next ? void turnOn() : turnOff())}
        />
      </Group>
      {on && allowed === false && (
        <View style={styles.problem}>
          <Text accessibilityRole="alert" size="small" color="destructive">
            {REMINDERS_BLOCKED}
          </Text>
          <TextButton
            label="open the phone's settings"
            onPress={() => void Linking.openSettings()}
          />
        </View>
      )}
      {failed && (
        <Text accessibilityRole="alert" size="small" color="destructive" style={styles.problem}>
          {REMINDERS_FAILED}
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  problem: { alignItems: "flex-start", gap: SPACE.small, paddingHorizontal: SPACE.medium },
});
