import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT } from "@/theme/constants";
import { Text } from "./Text";

type ChipProps = {
  label: string;
  onPress: () => void;
  selected?: boolean;
  // What a screen reader calls it: one of a few, one of many, or something to press
  role?: "radio" | "checkbox" | "button";
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Chip({
  label,
  onPress,
  selected = false,
  role = "button",
  accessibilityLabel = label,
  style,
}: ChipProps) {
  const { radius, selected: selectedPart } = useLookParts();
  const inverted = selectedPart === "inverted";
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={role === "button" ? undefined : { checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { borderRadius: radius },
        selected && { backgroundColor: inverted ? COLORS.foreground : COLORS.muted },
        pressed && styles.pressed,
        style,
      ]}
    >
      <Text color={!selected ? "mutedForeground" : inverted ? "background" : "foreground"}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: CONTROL_HEIGHT,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.6 },
});
