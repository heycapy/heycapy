import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { SPACE } from "@/theme/constants";
import { REMINDER_OFFER } from "./constants";
import { useReminders } from "./RemindersProvider";

// Asked here first: the phone's own question can only be asked once
export function ReminderOffer() {
  const { choice, turnOn, turnOff } = useReminders();
  if (choice) return null;
  return (
    <View style={styles.offer}>
      <Text size="small">{REMINDER_OFFER}</Text>
      <View style={styles.answers}>
        <TextButton label="turn on" onPress={() => void turnOn()} />
        <TextButton label="not now" tone="quiet" onPress={turnOff} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  offer: { gap: SPACE.small, paddingHorizontal: SPACE.medium, paddingTop: SPACE.medium },
  answers: { flexDirection: "row", gap: SPACE.medium },
});
