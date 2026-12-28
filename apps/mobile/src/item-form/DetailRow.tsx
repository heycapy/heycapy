import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Menu, type MenuChoice } from "@/components/Menu";
import { Text } from "@/components/Text";
import { COLORS, SPACE } from "@/theme/constants";
import type { Detail } from "./details";

type DetailRowProps = PropsWithChildren<{ detail: Detail; choices: MenuChoice[] }>;

// What is set, with a menu to change it, and under it what the menu has no room for
export function DetailRow({ detail, choices, children }: DetailRowProps) {
  return (
    <>
      <Menu choices={choices}>
        <View
          accessible
          accessibilityRole="button"
          accessibilityLabel={`${detail.name}, ${detail.value}`}
          style={styles.row}
        >
          <Icon name={detail.icon} color="mutedForeground" />
          <Text>{detail.name}</Text>
          <Text
            color="mutedForeground"
            numberOfLines={detail.short ? undefined : 1}
            style={styles.value}
          >
            {detail.value}
          </Text>
          <Icon name="choose" color="mutedForeground" size={16} />
        </View>
      </Menu>
      {children && <View style={styles.input}>{children}</View>}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    paddingVertical: SPACE.small,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: SPACE.medium,
  },
  value: { flex: 1, textAlign: "right" },
  // The drawer's own colour, as what is picked here is marked with the group's
  input: { margin: 2, marginTop: 0, padding: 12, gap: SPACE.small, backgroundColor: COLORS.card },
});
