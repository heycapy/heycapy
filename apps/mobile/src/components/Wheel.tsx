import { StyleSheet } from "react-native";
import { Host, Picker, Text } from "@expo/ui/swift-ui";
import { clipped, frame, labelsHidden, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";
import { useTheme } from "@/theme/ThemeProvider";

export type WheelProps<Value> = {
  label: string;
  value: Value;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
};

const HEIGHT = 160;

// The iPhone's own wheel. Each has a host of its own, whose edges keep a wheel next to it from
// taking its touches
export function Wheel<Value extends string | number>({
  label,
  value,
  options,
  onChange,
}: WheelProps<Value>) {
  const { theme } = useTheme();
  return (
    <Host colorScheme={theme.scheme} style={styles.wheel}>
      <Picker
        label={label}
        selection={value}
        onSelectionChange={onChange}
        modifiers={[
          pickerStyle("wheel"),
          frame({ maxWidth: Infinity }),
          frame({ height: HEIGHT }),
          clipped(),
          labelsHidden(),
        ]}
      >
        {options.map((option) => (
          <Text key={option.value} modifiers={[tag(option.value)]}>
            {option.label}
          </Text>
        ))}
      </Picker>
    </Host>
  );
}

const styles = StyleSheet.create({ wheel: { flex: 1, height: HEIGHT } });
