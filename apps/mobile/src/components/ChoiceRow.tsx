import { Pressable, StyleSheet } from "react-native";
import { CONTROL_HEIGHT } from "@/theme/constants";
import { Icon } from "./Icon";
import { Text } from "./Text";

type ChoiceRowProps = {
  label: string;
  hint?: string;
  // One of a few, one of many, or something to press
  role: "radio" | "checkbox" | "button";
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

export function ChoiceRow({
  label,
  hint,
  role,
  selected = false,
  disabled = false,
  onPress,
}: ChoiceRowProps) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={hint ? `${label}, ${hint}` : label}
      accessibilityState={role === "button" ? { disabled } : { checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Text color={selected ? "primary" : "foreground"} numberOfLines={1} style={styles.label}>
        {label}
      </Text>
      {hint && (
        <Text size="small" color="mutedForeground">
          {hint}
        </Text>
      )}
      {selected && <Icon name="check" color="primary" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: CONTROL_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 4,
  },
  label: { flex: 1 },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.4 },
});
