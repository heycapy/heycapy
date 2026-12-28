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
  onCapy?: () => void;
  onAdd?: () => void;
  // Left out where nothing can be added
  canAdd: boolean;
};

// In the person's own order, without the ones they hid
export function BarButtons({ listName, color, onSwitch, onCapy, onAdd, canAdd }: BarButtonsProps) {
  const styles = useStyles();
  const { barRadius } = useLookParts();
  const { order, hidden } = useBottomBar();

  const buttons: Record<BarButton, ReactNode> = {
    lists: (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${listName}, switch list`}
        onPress={onSwitch}
        style={({ pressed }) => [
          styles.list,
          { borderRadius: barRadius },
          pressed && styles.pressed,
        ]}
      >
        <ListDot color={color} />
        <Text numberOfLines={1} style={styles.name}>
          {listName}
        </Text>
        <Icon name="choose" color="mutedForeground" />
      </Pressable>
    ),
    capy: (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="ask capy"
        onPress={onCapy}
        style={({ pressed }) => [
          styles.square,
          styles.capy,
          { borderRadius: barRadius },
          pressed && styles.pressed,
        ]}
      >
        <Capy size={36} moves={false} />
      </Pressable>
    ),
    add: canAdd && (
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
      {order
        .filter((button) => !hidden.includes(button))
        .map((button) => (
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
    name: { flex: 1 },
    square: {
      width: BAR_HEIGHT,
      height: BAR_HEIGHT,
      alignItems: "center",
      justifyContent: "center",
    },
    capy: { backgroundColor: colors.muted },
    add: { backgroundColor: colors.primary },
    pressed: { opacity: 0.75 },
  })
);
