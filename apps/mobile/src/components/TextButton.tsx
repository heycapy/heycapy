import { Pressable, StyleSheet, View } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { CONTROL_HEIGHT, PILL_HEIGHT, SPACE } from "@/theme/constants";
import { useColors } from "@/theme/ThemeProvider";
import { Text } from "./Text";

const TONES = {
  main: { fill: "primarySoft", text: "primarySoftForeground" },
  // The answer next to the main one
  quiet: { fill: "muted", text: "mutedForeground" },
  danger: { fill: "destructiveSoft", text: "destructive" },
} as const;

type TextButtonProps = {
  label: string;
  // What a screen reader says, where the label alone could mean several things
  spoken?: string;
  tone?: keyof typeof TONES;
  disabled?: boolean;
  onPress: () => void;
};

// A small pill, with room around it that can be tapped too
export function TextButton({
  label,
  spoken = label,
  tone = "main",
  disabled = false,
  onPress,
}: TextButtonProps) {
  const colors = useColors();
  const { pillRadius } = useLookParts();
  const { fill, text } = TONES[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.off]}
    >
      <View style={[styles.pill, { borderRadius: pillRadius, backgroundColor: colors[fill] }]}>
        <Text strong={tone !== "quiet"} color={text}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: CONTROL_HEIGHT, alignItems: "center", justifyContent: "center" },
  pill: { minHeight: PILL_HEIGHT, justifyContent: "center", paddingHorizontal: SPACE.medium },
  pressed: { opacity: 0.6 },
  off: { opacity: 0.5 },
});
