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

const TRACK_PADDING = 3;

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
      {options.map((option) => {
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
              { borderRadius: Math.max(0, radius - TRACK_PADDING) },
              selected && { backgroundColor: inverted ? COLORS.foreground : COLORS.raised },
              pressed && styles.pressed,
            ]}
          >
            <Text
              size="small"
              strong={selected}
              color={!selected ? "mutedForeground" : inverted ? "background" : "foreground"}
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
    padding: TRACK_PADDING,
    backgroundColor: COLORS.muted,
  },
  segment: {
    flex: 1,
    minHeight: CONTROL_HEIGHT - 2 * TRACK_PADDING,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.6 },
});
