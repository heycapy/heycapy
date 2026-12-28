import { StyleSheet, View } from "react-native";
import { Picker } from "@expo/ui/community/picker";
import type { WheelProps } from "./Wheel";

// Android has no wheel of its own, a choice like this is a dropdown there
export function Wheel<Value extends string | number>({
  label,
  value,
  options,
  onChange,
}: WheelProps<Value>) {
  return (
    <View accessibilityLabel={label} style={styles.wheel}>
      <Picker selectedValue={value} onValueChange={onChange}>
        {options.map((option) => (
          <Picker.Item key={option.value} value={option.value} label={option.label} />
        ))}
      </Picker>
    </View>
  );
}

const styles = StyleSheet.create({ wheel: { flex: 1 } });
