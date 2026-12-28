import { ActivityIndicator, Pressable, StyleSheet } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { Text } from "./Text";

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "plain";
  loading?: boolean;
  disabled?: boolean;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
}: ButtonProps) {
  const { barRadius } = useLookParts();
  const off = disabled || loading;
  const color = variant === "primary" ? "primaryForeground" : "mutedForeground";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { borderRadius: barRadius },
        variant === "primary" && styles.primary,
        pressed && styles.pressed,
        off && styles.off,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={COLORS[color]} />
      ) : (
        <Text color={color} strong={variant === "primary"}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: CONTROL_HEIGHT,
    paddingHorizontal: SPACE.medium,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: COLORS.primary },
  pressed: { opacity: 0.75 },
  off: { opacity: 0.5 },
});
