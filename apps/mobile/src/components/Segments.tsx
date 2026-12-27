import { Pressable, StyleSheet, View } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT } from "@/theme/constants";
import { Text } from "./Text";

type SegmentsProps<Value> = {
  label: string;
  options: readonly { value: Value; label: string }[];
  isSelected: (value: Value) => boolean;
  many?: boolean;
  onPress: (value: Value) => void;
};

// A few short choices side by side, all the same width
export function Segments<Value extends string | number | boolean>({
  label,
  options,
  isSelected,
  many = false,
  onPress,
}: SegmentsProps<Value>) {
  const { radius, selected: selectedPart } = useLookParts();
  const inverted = selectedPart === "inverted";
  return (
    <View
      accessibilityRole={many ? undefined : "radiogroup"}
      accessibilityLabel={label}
      style={[styles.track, { borderRadius: radius }]}
    >
      {options.map((option, index) => {
        const selected = isSelected(option.value);
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole={many ? "checkbox" : "radio"}
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected }}
            onPress={() => onPress(option.value)}
            style={({ pressed }) => [
              styles.segment,
              index > 0 && styles.line,
              selected && { backgroundColor: inverted ? COLORS.foreground : COLORS.primary },
              pressed && styles.pressed,
            ]}
          >
            <Text
              size="small"
              strong={selected}
              color={!selected ? "foreground" : inverted ? "background" : "primaryForeground"}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  segment: {
    flex: 1,
    minHeight: CONTROL_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  line: { borderLeftWidth: 1, borderLeftColor: COLORS.border },
  pressed: { opacity: 0.6 },
});
