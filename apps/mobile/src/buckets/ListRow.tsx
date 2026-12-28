import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";

type ListRowProps = {
  label: string;
  mark?: ReactNode;
  count?: number;
  open?: boolean;
  // Leads to a page in the drawer instead of a list
  page?: boolean;
  onPress: () => void;
};

export function ListRow({ label, mark, count, open = false, page = false, onPress }: ListRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? label : `${label}, ${count}${page ? "" : " open"}`}
      accessibilityState={{ selected: open }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {mark}
      <Text numberOfLines={1} style={styles.label}>
        {label}
      </Text>
      {open && <Icon name="check" color="primary" />}
      {count !== undefined && <Text color="mutedForeground">{count}</Text>}
      {page && <Icon name="right" color="mutedForeground" size={16} />}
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
