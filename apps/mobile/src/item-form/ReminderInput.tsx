import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { MAX_REMINDERS_PER_ITEM } from "@heycapy/core/reminders/constants";
import { describeReminder, withReminder } from "@heycapy/core/reminders/custom";
import { Chip } from "@/components/Chip";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";
import { AddReminder } from "./AddReminder";

type ReminderInputProps = {
  value: number[];
  allDay: boolean;
  onChange: (value: number[]) => void;
};

export function ReminderInput({ value, allDay, onChange }: ReminderInputProps) {
  const [adding, setAdding] = useState(false);
  const full = value.length >= MAX_REMINDERS_PER_ITEM;

  function add(mins: number) {
    onChange(withReminder(value, mins));
    setAdding(false);
  }

  return (
    <View style={styles.input}>
      <View style={styles.chips}>
        {value.length === 0 && <Text color="mutedForeground">no reminders</Text>}
        {value.map((mins) => {
          const label = describeReminder(mins, allDay);
          return (
            <Chip
              key={mins}
              label={`${label} ×`}
              accessibilityLabel={`remove reminder ${label}`}
              onPress={() => onChange(value.filter((m) => m !== mins))}
            />
          );
        })}
        {!full && (
          <Chip
            label={adding ? "close" : "+ add"}
            accessibilityLabel={adding ? "close adding a reminder" : "add a reminder"}
            onPress={() => setAdding(!adding)}
          />
        )}
      </View>
      {full && (
        <Text size="small" color="mutedForeground">
          that&apos;s the most · remove one to add another
        </Text>
      )}
      {adding && !full && <AddReminder picked={value} allDay={allDay} onAdd={add} />}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { gap: SPACE.small },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACE.small },
});
