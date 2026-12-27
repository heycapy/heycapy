import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT } from "@/theme/constants";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { Text } from "./Text";

type ToolButtonProps = {
  // Everything it says to a screen reader, as it may show only an icon
  label: string;
  icon?: IconName;
  mark?: ReactNode;
  text?: string;
  // Something is set here
  set?: boolean;
  // What it opens is open
  open?: boolean;
  onPress: () => void;
};

export function ToolButton({
  label,
  icon,
  mark,
  text,
  set = false,
  open = false,
  onPress,
}: ToolButtonProps) {
  const { radius } = useLookParts();
  const color = set ? "primary" : "mutedForeground";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: open }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { borderRadius: radius },
        open && styles.open,
        pressed && styles.pressed,
      ]}
    >
      {mark}
      {icon && <Icon name={icon} color={color} />}
      {text !== undefined && (
        <Text size="small" color={color} numberOfLines={1} style={styles.text}>
          {text}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: CONTROL_HEIGHT,
    minHeight: CONTROL_HEIGHT,
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: COLORS.muted,
  },
  open: { borderColor: COLORS.primary },
  text: { flexShrink: 1 },
  pressed: { opacity: 0.6 },
});
