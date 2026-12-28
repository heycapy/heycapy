import type { PropsWithChildren } from "react";
import { useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { swipedAway } from "./swipe-away";

// Shorter than the settings panel's, so swiping left here doesn't open it
const START = 8;
const NEVER = -10_000;
const DOWN = 200;
const LEAVE_MS = 150;

type SwipeAwayProps = PropsWithChildren<{ style: StyleProp<ViewStyle>; onAway: () => void }>;

export function SwipeAway({ style, onAway, children }: SwipeAwayProps) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const pan = usePanGesture({
    activeOffsetX: [-START, START],
    activeOffsetY: [NEVER, START],
    onUpdate: ({ translationX, translationY }) => {
      "worklet";
      x.set(translationX);
      y.set(Math.max(0, translationY));
    },
    onDeactivate: (event) => {
      "worklet";
      const away = event.canceled ? undefined : swipedAway(event);
      const duration = { duration: LEAVE_MS };
      if (!away) {
        x.set(withTiming(0, duration));
        y.set(withTiming(0, duration));
        return;
      }
      const leave = (to: number) =>
        withTiming(to, duration, (finished) => {
          if (finished) scheduleOnRN(onAway);
        });
      if (away === "down") y.set(leave(DOWN));
      else x.set(leave(away === "left" ? -width : width));
    },
  });
  const moved = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
  }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View accessibilityLiveRegion="polite" style={[style, moved]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}
