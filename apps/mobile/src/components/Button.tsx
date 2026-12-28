import { ActivityIndicator, Pressable, StyleSheet } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { useColors } from "@/theme/ThemeProvider";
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
  const colors = useColors();
  const styles = useStyles();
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
        <ActivityIndicator color={colors[color]} />
      ) : (
        <Text color={color} strong={variant === "primary"}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    button: {
      minHeight: CONTROL_HEIGHT,
      paddingHorizontal: SPACE.medium,
      alignItems: "center",
      justifyContent: "center",
    },
    primary: { backgroundColor: colors.primary },
    pressed: { opacity: 0.75 },
    off: { opacity: 0.5 },
  })
);
