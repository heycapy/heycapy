import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import type { Paper } from "./paper";
import { PaperSheet } from "./PaperSheet";

type MovingPaperProps = {
  paper: Paper;
  // Where the list starts and how far it is scrolled
  top: SharedValue<number>;
  offset: SharedValue<number>;
};

// Behind the whole screen. The rows bring their own piece, this one stays in line with them
export function MovingPaper({ paper: { pattern, cell }, top, offset }: MovingPaperProps) {
  const moved = useAnimatedStyle(() => {
    const past = (top.get() - offset.get()) % cell;
    return { transform: [{ translateY: past > 0 ? past - cell : past }] };
  });
  return (
    <View pointerEvents="none" style={styles.screen}>
      <Animated.View style={[styles.sheet, { bottom: -2 * cell }, moved]}>
        <PaperSheet pattern={pattern} cell={cell} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  sheet: { position: "absolute", top: 0, left: 0, right: 0 },
});
