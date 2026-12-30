import { useRef, type PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import Swipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { tapFeedback } from "@/components/haptics";
import { PANEL_EDGE } from "@/components/SidePanel";
import { themedStyles } from "@/theme/themed-styles";

// Left out for an item that can't be moved, whose row stays where it is
type SwipeToMoveProps = PropsWithChildren<{ onSwipe?: () => void }>;

// Letting go after a swipe to the right asks where the item goes, and the row slides back
export function SwipeToMove({ onSwipe, children }: SwipeToMoveProps) {
  const styles = useStyles();
  const row = useRef<SwipeableMethods>(null);
  return (
    <Swipeable
      ref={row}
      overshootLeft={false}
      // Caught where nothing is under it too, or the swipe would count as a tap on the item
      overshootRight={false}
      // A swipe from the edge of the screen opens tweaks
      hitSlop={{ left: -PANEL_EDGE }}
      childrenContainerStyle={styles.row}
      onSwipeableWillOpen={() => {
        tapFeedback();
        row.current?.close();
        onSwipe?.();
      }}
      renderLeftActions={
        onSwipe &&
        (() => (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.under}
          >
            <Icon name="calendar" color="primaryForeground" />
            <Text size="small" color="primaryForeground">
              move…
            </Text>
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
    under: {
      width: 104,
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      backgroundColor: colors.primary,
    },
  })
);
