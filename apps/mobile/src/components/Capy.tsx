import { useEffect, useState } from "react";
import { AccessibilityInfo, Image, StyleSheet, View } from "react-native";
import sheet from "../../assets/capy-idle-blink.png";
import { CAPY_FPS, CAPY_FRAMES } from "./constants";

// public/sprites/capy-idle-blink.png, enlarged with hard edges: phones blur pixel art they scale up
export function Capy({ size, moves = true }: { size: number; moves?: boolean }) {
  const [frame, setFrame] = useState(0);
  const [still, setStill] = useState(true);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setStill);
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", setStill);
    return () => listener.remove();
  }, []);

  useEffect(() => {
    if (still || !moves) return;
    const timer = setInterval(() => setFrame((n) => (n + 1) % CAPY_FRAMES), 1000 / CAPY_FPS);
    return () => clearInterval(timer);
  }, [still, moves]);

  return (
    <View
      style={[styles.window, { width: size, height: size }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image
        source={sheet}
        alt=""
        resizeMode="stretch"
        fadeDuration={0}
        style={{
          width: size * CAPY_FRAMES,
          height: size,
          transform: [{ translateX: -size * frame }],
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ window: { overflow: "hidden" } });
