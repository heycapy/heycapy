import { StyleSheet, View } from "react-native";
import { TextButton } from "@/components/TextButton";
import { Picker } from "@/item-form/Picker";
import { clockOf, dateOf } from "./clock";

type ClockPickerProps = {
  // "HH:MM"
  value: string;
  // Nothing is picked yet, so what it opens on counts as picked
  empty?: boolean;
  onChange: (value: string) => void;
  onClose: () => void;
};

export function ClockPicker({ value, empty = false, onChange, onClose }: ClockPickerProps) {
  return (
    <>
      <Picker
        mode="time"
        value={dateOf(value)}
        empty={empty}
        onPick={(date) => onChange(clockOf(date))}
        onClose={onClose}
      />
      {process.env.EXPO_OS === "ios" && (
        <View style={styles.done}>
          <TextButton label="done" onPress={onClose} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({ done: { alignItems: "flex-end" } });
