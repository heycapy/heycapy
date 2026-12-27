import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CUSTOM_REMINDER_UNITS, MAX_REMINDER_OFFSET_MINS } from "@heycapy/core/reminders/constants";
import { Button } from "@/components/Button";
import { Segments } from "@/components/Segments";
import { SPACE } from "@/theme/constants";
import { FIRST_REMINDER_UNIT_MINS } from "./constants";
import { FormRow } from "./FormRow";
import { Stepper } from "./Stepper";

export function CustomReminder({ onAdd }: { onAdd: (mins: number) => void }) {
  const [amount, setAmount] = useState(1);
  const [unit, setUnit] = useState<number>(FIRST_REMINDER_UNIT_MINS);
  const max = Math.floor(MAX_REMINDER_OFFSET_MINS / unit);
  const units = CUSTOM_REMINDER_UNITS.map(({ mins, name }) => ({
    value: mins,
    label: name === "min" || amount === 1 ? name : `${name}s`,
  }));

  return (
    <View style={styles.custom}>
      <FormRow label="how long before">
        <Stepper label="how long before" value={amount} max={max} onChange={setAmount} />
        <Segments
          label="unit"
          options={units}
          isSelected={(mins) => mins === unit}
          onPress={(mins) => {
            setUnit(mins);
            setAmount(Math.min(amount, Math.floor(MAX_REMINDER_OFFSET_MINS / mins)));
          }}
        />
      </FormRow>
      <Button label="add this reminder" onPress={() => onAdd(amount * unit)} />
    </View>
  );
}

const styles = StyleSheet.create({
  custom: { gap: SPACE.medium, paddingVertical: SPACE.small },
});
