import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Check } from "@/components/marks";
import { Text } from "@/components/Text";
import { COLORS, SPACE } from "@/theme/constants";

type ListRowProps = {
  label: string;
  mark?: ReactNode;
  count?: number;
  open?: boolean;
  onPress: () => void;
};

export function ListRow({ label, mark, count, open = false, onPress }: ListRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? label : `${label}, ${count} open`}
      accessibilityState={{ selected: open }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {mark}
      <Text numberOfLines={1} style={styles.label}>
        {label}
      </Text>
      {open && <Check color={COLORS.primary} />}
      {count !== undefined && <Text color="mutedForeground">{count}</Text>}
    </Pressable>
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
  label: { flex: 1 },
  pressed: { opacity: 0.6 },
});
