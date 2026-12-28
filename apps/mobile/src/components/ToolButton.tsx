import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CONTROL_HEIGHT, TOOL_PADDING } from "@/theme/constants";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { Menu, type MenuChoice } from "./Menu";
import { Text } from "./Text";

type ToolFaceProps = {
  icon?: IconName;
  mark?: ReactNode;
  text?: string;
  // Something is set here
  set?: boolean;
  // What it opens is open
  open?: boolean;
};

// Everything it says to a screen reader, as it may show only an icon
type Labelled = ToolFaceProps & { label: string };

function ToolFace({ icon, mark, text, set = false, open = false }: ToolFaceProps) {
  const color = set || open ? "primary" : "mutedForeground";
  return (
    <View style={styles.face}>
      {mark}
      {icon && <Icon name={icon} color={color} />}
      {text !== undefined && (
        <Text size="small" color={color} numberOfLines={1} style={styles.text}>
          {text}
        </Text>
      )}
    </View>
  );
}

export function ToolButton({ label, onPress, ...face }: Labelled & { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: face.open ?? false }}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <ToolFace {...face} />
    </Pressable>
  );
}

// Goes on and off itself
export function ToolSwitch({ label, onPress, ...face }: Labelled & { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: face.set ?? false }}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <ToolFace {...face} />
    </Pressable>
  );
}

export function ToolMenu({ label, choices, ...face }: Labelled & { choices: MenuChoice[] }) {
  return (
    <Menu choices={choices}>
      <View accessible accessibilityRole="button" accessibilityLabel={label}>
        <ToolFace {...face} />
      </View>
    </Menu>
  );
}

const styles = StyleSheet.create({
  face: {
    minWidth: CONTROL_HEIGHT,
    minHeight: CONTROL_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: TOOL_PADDING,
  },
  text: { flexShrink: 1 },
  pressed: { opacity: 0.6 },
});
