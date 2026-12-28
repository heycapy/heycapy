import { Fragment, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Capy } from "@/components/Capy";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { BAR_HEIGHT, SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { useBottomBar } from "./bottom-bar";
import type { BarButton } from "./constants";
import { ListDot } from "./ListDot";

export type BarButtonsProps = {
  listName: string;
  color: string;
  onSwitch?: () => void;
  onSearch?: () => void;
  onCapy?: () => void;
  onAdd?: () => void;
  // Left out where nothing can be added
  canAdd: boolean;
};

// In the person's own order, without the ones they hid
export function BarButtons({
  listName,
  color,
  onSwitch,
  onSearch,
  onCapy,
  onAdd,
  canAdd,
}: BarButtonsProps) {
  const styles = useStyles();
  const { barRadius } = useLookParts();
  const { order, hidden } = useBottomBar();
  const shown = order.filter((button) => !hidden.includes(button) && (button !== "add" || canAdd));
  // Leaves the list's name as much room as there is
  const full = shown.length === order.length;

  const buttons: Record<BarButton, ReactNode> = {
    lists: (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${listName}, switch list`}
        onPress={onSwitch}
        style={({ pressed }) => [
          styles.list,
          full && styles.tight,
          { borderRadius: barRadius },
          pressed && styles.pressed,
        ]}
      >
        <ListDot color={color} />
        <Text numberOfLines={1} style={styles.name}>
          {listName}
        </Text>
        {!full && <Icon name="choose" color="mutedForeground" />}
      </Pressable>
    ),
    search: (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="search"
        onPress={onSearch}
        style={({ pressed }) => [
          styles.square,
          styles.quiet,
          { borderRadius: barRadius },
          pressed && styles.pressed,
        ]}
      >
        <Icon name="search" color="mutedForeground" />
      </Pressable>
    ),
    capy: (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="ask capy"
        onPress={onCapy}
        style={({ pressed }) => [
          styles.square,
          styles.quiet,
          { borderRadius: barRadius },
          pressed && styles.pressed,
        ]}
      >
        <Capy size={36} moves={false} />
      </Pressable>
    ),
    add: (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="add item"
        onPress={onAdd}
        style={({ pressed }) => [
          styles.square,
          styles.add,
          { borderRadius: barRadius },
          pressed && styles.pressed,
        ]}
      >
        <Icon name="plus" color="primaryForeground" />
      </Pressable>
    ),
  };

  return (
    <View style={styles.buttons}>
      {shown.map((button) => (
        <Fragment key={button}>{buttons[button]}</Fragment>
      ))}
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    buttons: { flexDirection: "row", gap: 10 },
    list: {
      flex: 1,
      minHeight: BAR_HEIGHT,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingHorizontal: SPACE.medium + 2,
      backgroundColor: colors.muted,
    },
    tight: { gap: 6, paddingHorizontal: 12 },
    name: { flex: 1 },
    square: {
      width: BAR_HEIGHT,
      height: BAR_HEIGHT,
      alignItems: "center",
      justifyContent: "center",
    },
    quiet: { backgroundColor: colors.muted },
    add: { backgroundColor: colors.primary },
    pressed: { opacity: 0.75 },
  })
);
