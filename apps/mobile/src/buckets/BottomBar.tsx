import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Capy } from "@/components/Capy";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { BAR_HEIGHT, SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { ListDot } from "./ListDot";

type BottomBarProps = {
  listName: string;
  color: string;
  onSwitch: () => void;
  // Left out when the person hid capy
  onCapy?: () => void;
  // Left out where nothing can be added
  onAdd?: () => void;
};

export function BottomBar({ listName, color, onSwitch, onCapy, onAdd }: BottomBarProps) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  const { barRadius } = useLookParts();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottom, SPACE.medium) }]}>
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
      {onCapy && (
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
      )}
      {onAdd && (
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
      )}
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    bar: {
      flexDirection: "row",
      gap: 10,
      paddingHorizontal: SPACE.medium,
      paddingTop: SPACE.small,
    },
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
