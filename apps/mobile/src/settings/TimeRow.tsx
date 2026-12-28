import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { Picker } from "@/item-form/Picker";
import { clockName, clockOf, dateOf } from "./clock";
import { ROW } from "./row";

type TimeRowProps = {
  label: string;
  // "HH:MM"
  value: string;
  open: boolean;
  onOpen: (open: boolean) => void;
  onChange: (value: string) => void;
};

export function TimeRow({ label, value, open, onOpen, onChange }: TimeRowProps) {
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${clockName(value)}`}
        accessibilityState={{ expanded: open }}
        onPress={() => onOpen(!open)}
        style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
      >
        <Text>{label}</Text>
        <Text color={open ? "primarySoftForeground" : "mutedForeground"} style={ROW.value}>
          {clockName(value)}
        </Text>
      </Pressable>
      {open && (
        <Picker
          mode="time"
          value={dateOf(value)}
          empty={false}
          onPick={(date) => onChange(clockOf(date))}
          onClose={() => onOpen(false)}
        />
      )}
      {open && process.env.EXPO_OS === "ios" && (
        <View style={styles.done}>
          <TextButton label="done" onPress={() => onOpen(false)} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({ done: { alignItems: "flex-end" } });
