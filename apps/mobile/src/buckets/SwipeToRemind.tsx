import { useRef, type PropsWithChildren } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Swipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import type { QuickRemindChoice } from "@heycapy/core/reminders/constants";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { tapFeedback } from "@/components/haptics";
import { COLORS } from "@/theme/constants";
import { choiceLabel } from "./later";

type SwipeToRemindProps = PropsWithChildren<{
  choices: QuickRemindChoice[];
  enabled: boolean;
  onOpen: (row: SwipeableMethods) => void;
  onPick: (choice: QuickRemindChoice) => void;
}>;

// Swiping right uncovers the buttons. A screen reader gets the same as actions of the row
export function SwipeToRemind({ choices, enabled, onOpen, onPick, children }: SwipeToRemindProps) {
  const row = useRef<SwipeableMethods>(null);
  return (
    <Swipeable
      ref={row}
      enabled={enabled}
      overshootLeft={false}
      childrenContainerStyle={styles.row}
      onSwipeableWillOpen={() => row.current && onOpen(row.current)}
      renderLeftActions={(_progress, _translation, { close }) => (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.buttons}
        >
          {choices.map((choice, index) => {
            const { color, backgroundColor } = index === 0 ? FACES.first : FACES.other;
            return (
              <Pressable
                key={choice}
                onPress={() => {
                  tapFeedback();
                  close();
                  onPick(choice);
                }}
                style={({ pressed }) => [
                  styles.button,
                  { backgroundColor },
                  pressed && styles.pressed,
                ]}
              >
                <Icon name="clock" color={color} />
                <Text size="small" color={color} numberOfLines={1}>
                  {choiceLabel(choice)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    >
      {children}
    </Swipeable>
  );
}

const FACES = {
  first: { color: "primaryForeground", backgroundColor: COLORS.primary },
  other: { color: "foreground", backgroundColor: COLORS.muted },
} as const;

const styles = StyleSheet.create({
  // Covers the buttons until it is swiped
  row: { backgroundColor: COLORS.background },
  buttons: { flexDirection: "row" },
  button: { width: 88, alignItems: "center", justifyContent: "center", gap: 4 },
  pressed: { opacity: 0.75 },
});
