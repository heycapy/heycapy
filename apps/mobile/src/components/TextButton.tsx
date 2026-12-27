import { Pressable, StyleSheet } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { Text } from "./Text";

type TextButtonProps = { label: string; destructive?: boolean; onPress: () => void };

export function TextButton({ label, destructive = false, onPress }: TextButtonProps) {
  const { textButton, radius } = useLookParts();
  const bracketed = textButton === "bracketed";
  const color = bracketed ? "primary" : "foreground";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        !bracketed && [styles.framed, { borderRadius: radius }],
        pressed && styles.pressed,
      ]}
    >
      <Text color={destructive ? "destructive" : color}>{bracketed ? `[${label}]` : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: CONTROL_HEIGHT, alignItems: "center", justifyContent: "center" },
  framed: { borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: SPACE.medium },
  pressed: { opacity: 0.6 },
});
