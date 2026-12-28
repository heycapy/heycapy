import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { Wheel } from "@/components/Wheel";
import { SPACE } from "@/theme/constants";
import { FIRST_REMINDER, REMINDER_UNITS } from "./constants";

type CustomReminderProps = {
  // Those there are already, in minutes before
  reminders: number[];
  // When one that many minutes before goes out
  says: (mins: number) => string;
  onAdd: (mins: number) => void;
  onClose: () => void;
};

const UNITS = REMINDER_UNITS.map(({ mins, label }) => ({ value: mins, label }));
const maxOf = (unit: number) => REMINDER_UNITS.find(({ mins }) => mins === unit)?.max ?? 1;

export function CustomReminder({ reminders, says, onAdd, onClose }: CustomReminderProps) {
  const [amount, setAmount] = useState(FIRST_REMINDER.amount);
  const [unit, setUnit] = useState(FIRST_REMINDER.unit);
  const mins = amount * unit;
  const already = reminders.includes(mins);

  return (
    <View style={styles.custom}>
      <View style={styles.wheels}>
        <Wheel
          label="how long before"
          value={amount}
          options={Array.from({ length: maxOf(unit) }, (_, i) => ({
            value: i + 1,
            label: String(i + 1),
          }))}
          onChange={setAmount}
        />
        <Wheel
          label="unit"
          value={unit}
          options={UNITS}
          onChange={(next) => {
            setUnit(next);
            setAmount(Math.min(amount, maxOf(next)));
          }}
        />
        <Text color="mutedForeground">before</Text>
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.says}>
        {says(mins)}
      </Text>
      <Button
        label={already ? "already set" : "add this reminder"}
        disabled={already}
        onPress={() => onAdd(mins)}
      />
      <Button label="cancel" variant="plain" onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  custom: { gap: SPACE.small, paddingVertical: SPACE.small },
  wheels: { flexDirection: "row", alignItems: "center", gap: SPACE.small },
  says: { textAlign: "center" },
});
