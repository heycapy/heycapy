import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { COLORS, CONTROL_HEIGHT, FONT_SIZE, RADIUS, SPACE } from "@/theme/constants";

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
  const off = disabled || loading;
  const color = variant === "primary" ? COLORS.primaryForeground : COLORS.mutedForeground;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === "primary" && styles.primary,
        pressed && styles.pressed,
        off && styles.off,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text style={[styles.label, { color }, variant === "primary" && styles.strong]}>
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
    borderRadius: RADIUS,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: COLORS.primary },
  pressed: { opacity: 0.75 },
  off: { opacity: 0.5 },
  label: { fontSize: FONT_SIZE.body },
  strong: { fontWeight: "600" },
});
