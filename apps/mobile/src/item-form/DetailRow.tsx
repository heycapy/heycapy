import type { PropsWithChildren } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Menu, type MenuChoice } from "@/components/Menu";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import type { Detail } from "./details";

type DetailRowProps = PropsWithChildren<{ detail: Detail; choices: MenuChoice[] }>;
type DetailButtonProps = { detail: Detail; onPress: () => void };

// What is set, with a menu to change it, and under it what the menu has no room for
export function DetailRow({ detail, choices, children }: DetailRowProps) {
  const styles = useStyles();
  return (
    <>
      <Menu choices={choices}>
        <View accessible accessibilityRole="button" accessibilityLabel={spoken(detail)}>
          <RowFace detail={detail} />
        </View>
      </Menu>
      {children && <View style={styles.input}>{children}</View>}
    </>
  );
}

// Opens a drawer instead
export function DetailButton({ detail, onPress }: DetailButtonProps) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken(detail)}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <RowFace detail={detail} />
    </Pressable>
  );
}

const spoken = ({ name, value }: Detail) => `${name}, ${value}`;

function RowFace({ detail }: { detail: Detail }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Icon name={detail.icon} color="mutedForeground" />
      <Text>{detail.name}</Text>
      <Text color="mutedForeground" numberOfLines={1} style={styles.value}>
        {detail.value}
      </Text>
      <Icon name="choose" color="mutedForeground" size={16} />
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
    value: { flex: 1, textAlign: "right" },
    pressed: { opacity: 0.6 },
    // The drawer's own colour, as what is picked here is marked with the group's
    input: { margin: 2, marginTop: 0, padding: 12, gap: SPACE.small, backgroundColor: colors.card },
  })
);
