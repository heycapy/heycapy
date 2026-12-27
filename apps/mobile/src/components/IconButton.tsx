import { Pressable, StyleSheet } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT } from "@/theme/constants";
import { Icon } from "./Icon";
import type { IconName } from "./icons";

type IconButtonProps = { icon: IconName; label: string; disabled?: boolean; onPress: () => void };

export function IconButton({ icon, label, disabled = false, onPress }: IconButtonProps) {
  const { radius } = useLookParts();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { borderRadius: radius },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon name={icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: CONTROL_HEIGHT,
    height: CONTROL_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.muted,
  },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.4 },
});
