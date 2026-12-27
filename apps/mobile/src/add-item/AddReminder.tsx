import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CUSTOM_REMINDER_UNITS, REMINDER_PRESETS } from "@heycapy/core/reminders/constants";
import { customReminder, describeReminder } from "@heycapy/core/reminders/custom";
import { Chip } from "@/components/Chip";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import { SPACE } from "@/theme/constants";
import { FIRST_REMINDER_UNIT_MINS, REMINDER_AMOUNT_DIGITS } from "./constants";
import { FormRow } from "./FormRow";

type AddReminderProps = { picked: number[]; allDay: boolean; onAdd: (mins: number) => void };

export function AddReminder({ picked, allDay, onAdd }: AddReminderProps) {
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState<number>(FIRST_REMINDER_UNIT_MINS);
  const [error, setError] = useState("");

  function addCustom() {
    const custom = customReminder(amount, unit);
    if (!custom.ok) return setError(custom.error);
    onAdd(custom.mins);
  }

  return (
    <View style={styles.add}>
      <View style={styles.chips}>
        {REMINDER_PRESETS.filter((mins) => !picked.includes(mins)).map((mins) => (
          <Chip key={mins} label={describeReminder(mins, allDay)} onPress={() => onAdd(mins)} />
        ))}
      </View>
      <FormRow label="or your own time before">
        <View style={styles.chips}>
          <TextField
            label="how long before"
            value={amount}
            onChangeText={(typed) => {
              setAmount(typed.replace(/\D/g, ""));
              setError("");
            }}
            placeholder="3"
            keyboardType="number-pad"
            maxLength={REMINDER_AMOUNT_DIGITS}
            style={styles.amount}
          />
          {CUSTOM_REMINDER_UNITS.map(({ mins, name }) => (
            <Chip
              key={mins}
              role="radio"
              label={name === "min" ? name : `${name}s`}
              selected={unit === mins}
              onPress={() => {
                setUnit(mins);
                setError("");
              }}
            />
          ))}
          <TextButton label="add this" onPress={addCustom} />
        </View>
      </FormRow>
      {error !== "" && (
        <Text accessibilityRole="alert" size="small" color="destructive">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  add: { gap: SPACE.medium },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACE.small },
  amount: { width: 72, textAlign: "center", paddingHorizontal: SPACE.small },
});
