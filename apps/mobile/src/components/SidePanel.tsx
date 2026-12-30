import { useEffect, useState, type PropsWithChildren, type ReactNode } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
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

// How much of the screen it covers, the rest shows what is under it
const PART = 0.86;
const MAX_WIDTH = 400;
// Where a swipe can start, counted from its side. Further in, the same swipe moves an item
export const PANEL_EDGE = 40;
// Less would open it while scrolling
const START = 10;
const UP_OR_DOWN = 15;
const SLIDE: WithSpringConfig = { damping: 40, stiffness: 500, mass: 1, overshootClamping: true };

type SidePanelProps = PropsWithChildren<{
  side: "left" | "right";
  // Also opens by swiping from its edge
  swipes?: boolean;
  open: boolean;
  panel: ReactNode;
  onOpenChange: (open: boolean) => void;
  // Out of sight, once it has slid away
  onClosed: () => void;
}>;

// Slides in over what is around it, and is swiped back to its own side
export function SidePanel({
  side,
  swipes = false,
  open,
  panel,
  onOpenChange,
  onClosed,
  children,
}: SidePanelProps) {
  const styles = useStyles();
  const window = useWindowDimensions();
  const width = Math.min(window.width * PART, MAX_WIDTH);
  // Which way it moves in
  const inwards = side === "left" ? 1 : -1;
  const edge = side === "left" ? { left: 0, width: PANEL_EDGE } : { right: 0, width: PANEL_EDGE };
  const pulls = open ? -inwards : inwards;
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
    enabled: open || swipes,
    hitSlop: open ? undefined : edge,
    activeOffsetX: pulls * START,
    failOffsetY: [-UP_OR_DOWN, UP_OR_DOWN],
    onActivate: () => {
      "worklet";
      start.set(part.get());
      scheduleOnRN(setShown, true);
    },
    onUpdate: ({ translationX }) => {
      "worklet";
      part.set(Math.min(Math.max(start.get() + (inwards * translationX) / width, 0), 1));
    },
    onDeactivate: ({ translationX, velocityX, canceled }) => {
      "worklet";
      const turns = !canceled && finishesPull(translationX * pulls, velocityX * pulls);
      slide(turns !== open ? 1 : 0, (inwards * velocityX) / width);
      if (turns) scheduleOnRN(onOpenChange, !open);
    },
  });

  const slid = useAnimatedStyle(() => ({
    transform: [{ translateX: (part.get() - 1) * inwards * width }],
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
          style={[styles.panel, { width, [side]: 0 }, slid]}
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
    panel: { position: "absolute", top: 0, bottom: 0, backgroundColor: colors.card },
  })
);
