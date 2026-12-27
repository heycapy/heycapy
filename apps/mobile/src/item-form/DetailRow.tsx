import type { PropsWithChildren } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { COLORS, SPACE } from "@/theme/constants";
import type { Detail } from "./details";

type DetailRowProps = PropsWithChildren<{ detail: Detail; open: boolean; onPress: () => void }>;

// What is set, and under it what changes it while the row is open
export function DetailRow({ detail, open, onPress, children }: DetailRowProps) {
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${detail.name}, ${detail.value}`}
        accessibilityState={{ expanded: open }}
        onPress={() => {
          Keyboard.dismiss();
          onPress();
        }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <Icon name={detail.icon} color={open ? "primary" : "mutedForeground"} />
        <Text>{detail.name}</Text>
        <Text color={open ? "primary" : "mutedForeground"} numberOfLines={1} style={styles.value}>
          {detail.value}
        </Text>
        <Icon name="choose" color="mutedForeground" size={16} />
      </Pressable>
      {open && <View style={styles.input}>{children}</View>}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: SPACE.medium,
  },
  value: { flex: 1, textAlign: "right" },
  // The drawer's own colour, as what is picked here is marked with the group's
  input: { margin: 2, marginTop: 0, padding: 12, backgroundColor: COLORS.card },
  pressed: { opacity: 0.6 },
});
