import { useRef, type PropsWithChildren } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Swipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { tapFeedback } from "@/components/haptics";
import { PANEL_EDGE } from "@/components/SidePanel";
import { themedStyles } from "@/theme/themed-styles";
import { useItemSize } from "./item-size";

type SwipeRowProps = PropsWithChildren<{
  onSwipe: (row: SwipeableMethods | null) => void;
  // Both left out for an item that can't be changed, whose row stays where it is
  onMove?: () => void;
  onDelete?: () => void;
}>;

// To the right asks where the item goes, and the row slides back. To the left only uncovers
// delete, which has to be tapped
export function SwipeRow({ onSwipe, onMove, onDelete, children }: SwipeRowProps) {
  const styles = useStyles();
  const row = useRef<SwipeableMethods>(null);
  const under = [styles.under, useItemSize() === "compact" && styles.beside];
  return (
    <Swipeable
      ref={row}
      // Caught where nothing is under it too, or the swipe would count as a tap on the item
      overshootLeft={false}
      overshootRight={false}
      // A swipe from the edge of the screen opens tweaks
      hitSlop={{ left: -PANEL_EDGE }}
      childrenContainerStyle={styles.row}
      onSwipeableOpenStartDrag={() => onSwipe(row.current)}
      onSwipeableWillOpen={(direction) => {
        tapFeedback();
        if (direction === SwipeDirection.LEFT) return;
        row.current?.close();
        onMove?.();
      }}
      renderLeftActions={
        onMove &&
        (() => (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[under, styles.move]}
          >
            <Icon name="calendar" color="primaryForeground" />
            <Text size="small" color="primaryForeground">
              move…
            </Text>
          </View>
        ))
      }
      renderRightActions={
        onDelete &&
        (() => (
          // A screen reader has delete among the item's own actions
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.side}
          >
            <Pressable
              onPress={onDelete}
              style={({ pressed }) => [under, styles.delete, pressed && styles.pressed]}
            >
              <Icon name="trash" color="background" />
              <Text size="small" color="background">
                delete
              </Text>
            </Pressable>
          </View>
        ))
      }
    >
      {children}
    </Swipeable>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    // Covers what is under it until it is swiped
    row: { backgroundColor: colors.background },
    side: { flexDirection: "row" },
    under: { width: 104, alignItems: "center", justifyContent: "center", gap: 4 },
    // A compact row is too low for the icon above the word
    beside: { flexDirection: "row" },
    move: { backgroundColor: colors.primary },
    delete: { backgroundColor: colors.destructive },
    pressed: { opacity: 0.6 },
  })
);
