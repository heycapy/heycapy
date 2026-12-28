import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Menu, type MenuChoice } from "@/components/Menu";
import { Switch } from "@/components/Switch";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import type { Detail } from "./details";

type DetailRowProps = PropsWithChildren<{ detail: Detail; choices: MenuChoice[] }>;

// What is set, with a menu to change it, and under it what the menu has no room for
export function DetailRow({ detail, choices, children }: DetailRowProps) {
  const styles = useStyles();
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
          <Text color="mutedForeground" numberOfLines={1} style={styles.value}>
            {detail.value}
          </Text>
          <Icon name="choose" color="mutedForeground" size={16} />
        </View>
      </Menu>
      {children && <View style={styles.input}>{children}</View>}
    </>
  );
}

export function DetailSwitch({
  detail,
  onChange,
}: {
  detail: Detail;
  onChange: (on: boolean) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Icon name={detail.icon} color="mutedForeground" />
      <Text style={styles.name}>{detail.name}</Text>
      <Switch label={detail.name} on={detail.set} onChange={onChange} />
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    row: {
      minHeight: 52,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: SPACE.medium,
    },
    name: { flex: 1 },
    value: { flex: 1, textAlign: "right" },
    // The drawer's own colour, as what is picked here is marked with the group's
    input: { margin: 2, marginTop: 0, padding: 12, gap: SPACE.small, backgroundColor: colors.card },
  })
);
