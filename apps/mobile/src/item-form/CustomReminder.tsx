import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { SPACE } from "@/theme/constants";
import { AmountWheels } from "./AmountWheels";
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
      <AmountWheels
        label="how long before"
        after="before"
        amount={amount}
        max={maxOf(unit)}
        unit={unit}
        units={UNITS}
        onAmount={setAmount}
        onUnit={(next) => {
          setUnit(next);
          setAmount(Math.min(amount, maxOf(next)));
        }}
      />
      <Text accessibilityLiveRegion="polite" style={styles.says}>
        {says(mins)}
      </Text>
      <View style={styles.answers}>
        <TextButton label="cancel" tone="quiet" onPress={onClose} />
        <Button
          label={already ? "already set" : "add reminder"}
          disabled={already}
          onPress={() => onAdd(mins)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  custom: { gap: SPACE.small, paddingVertical: SPACE.small },
  says: { textAlign: "center" },
  answers: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
