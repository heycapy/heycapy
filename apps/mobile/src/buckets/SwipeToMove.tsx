import { useRef, type PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import Swipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { tapFeedback } from "@/components/haptics";
import { themedStyles } from "@/theme/themed-styles";

// Further than any finger can go
const NEVER = -10_000;

type SwipeToMoveProps = PropsWithChildren<{ enabled: boolean; onSwipe: () => void }>;

// Letting go after a swipe to the right asks where the item goes, and the row slides back
export function SwipeToMove({ enabled, onSwipe, children }: SwipeToMoveProps) {
  const styles = useStyles();
  const row = useRef<SwipeableMethods>(null);
  return (
    <Swipeable
      ref={row}
      enabled={enabled}
      overshootLeft={false}
      // Swiping left opens the settings, so a row leaves it alone
      dragOffsetFromRight={NEVER}
      childrenContainerStyle={styles.row}
      onSwipeableWillOpen={() => {
        tapFeedback();
        row.current?.close();
        onSwipe();
      }}
      renderLeftActions={() => (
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
      )}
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
