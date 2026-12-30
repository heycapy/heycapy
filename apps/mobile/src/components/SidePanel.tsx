import { useEffect, useState, type PropsWithChildren, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type WithSpringConfig,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { themedStyles } from "@/theme/themed-styles";
import { finishesPull } from "./side-panel";

// Where a swipe can start, counted from the left. Further in, the same swipe moves an item
export const PANEL_EDGE = 40;
// Less would open it while scrolling
const START = 10;
const UP_OR_DOWN = 15;
const SLIDE: WithSpringConfig = { damping: 40, stiffness: 500, mass: 1, overshootClamping: true };

type SidePanelProps = PropsWithChildren<{
  open: boolean;
  width: number;
  panel: ReactNode;
  onOpenChange: (open: boolean) => void;
  // Out of sight, once it has slid away
  onClosed: () => void;
}>;

// Slides in from the left over what is around it, also by swiping from that edge
export function SidePanel({
  open,
  width,
  panel,
  onOpenChange,
  onClosed,
  children,
}: SidePanelProps) {
  const styles = useStyles();
  // From 0 for closed to 1 for open
  const part = useSharedValue(0);
  const start = useSharedValue(0);
  // Also while a finger is still pulling it in
  const [shown, setShown] = useState(false);
  if (open && !shown) setShown(true);

  function closed() {
    setShown(false);
    onClosed();
  }

  function slide(to: 0 | 1, velocity = 0) {
    "worklet";
    part.set(
      withSpring(to, { ...SLIDE, velocity }, (finished) => {
        if (finished && to === 0) scheduleOnRN(closed);
      })
    );
  }

  useEffect(() => {
    slide(open ? 1 : 0);
    // Only when it is told to: a pull slides it there itself
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pull = usePanGesture({
    hitSlop: open ? undefined : { left: 0, width: PANEL_EDGE },
    activeOffsetX: open ? -START : START,
    failOffsetY: [-UP_OR_DOWN, UP_OR_DOWN],
    onActivate: () => {
      "worklet";
      start.set(part.get());
      scheduleOnRN(setShown, true);
    },
    onUpdate: ({ translationX }) => {
      "worklet";
      part.set(Math.min(Math.max(start.get() + translationX / width, 0), 1));
    },
    onDeactivate: ({ translationX, velocityX, canceled }) => {
      "worklet";
      const way = open ? -1 : 1;
      const turns = !canceled && finishesPull(translationX * way, velocityX * way);
      slide(turns !== open ? 1 : 0, velocityX / width);
      if (turns) scheduleOnRN(onOpenChange, !open);
    },
  });

  const slid = useAnimatedStyle(() => ({
    transform: [{ translateX: (part.get() - 1) * width }],
  }));
  const dimmed = useAnimatedStyle(() => ({ opacity: part.get() }));

  return (
    <GestureDetector gesture={pull}>
      <View style={styles.screen}>
        <View
          importantForAccessibility={open ? "no-hide-descendants" : "auto"}
          style={styles.screen}
        >
          {children}
        </View>
        <Animated.View pointerEvents={open ? "auto" : "none"} style={[styles.shade, dimmed]}>
          <Pressable accessible={false} style={styles.screen} onPress={() => onOpenChange(false)} />
        </Animated.View>
        <Animated.View
          // It waits beside the screen, where a screen reader would still find it
          accessibilityElementsHidden={!shown}
          importantForAccessibility={shown ? "auto" : "no-hide-descendants"}
          accessibilityViewIsModal={open}
          style={[styles.panel, { width }, slid]}
        >
          {panel}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1 },
    shade: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0, 0, 0, 0.7)" },
    panel: { position: "absolute", top: 0, bottom: 0, left: 0, backgroundColor: colors.card },
  })
);
