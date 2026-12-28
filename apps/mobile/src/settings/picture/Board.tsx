import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Svg, { Path, Rect } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { avatarRuns, type AvatarCells } from "@heycapy/core/people/avatar";
import { AVATAR_SIZE } from "@heycapy/core/people/constants";
import { useLookParts } from "@/looks/LookProvider";
import { AVATAR_COLORS } from "@/theme/constants";
import { useColors } from "@/theme/ThemeProvider";
import { BOARD_MAX_SIZE } from "./constants";
import { cellUnder } from "./drawing";

type BoardProps = {
  cells: AvatarCells;
  // From the square the finger was on before, undefined when it just came down
  onDraw: (from: number | undefined, to: number) => void;
  onLift: () => void;
};

export function Board({ cells, onDraw, onLift }: BoardProps) {
  const colors = useColors();
  const { radius } = useLookParts();
  const [width, setWidth] = useState(0);
  // Every square a whole number of points, or thin lines show between them
  const square = Math.floor(Math.min(width, BOARD_MAX_SIZE) / AVATAR_SIZE);
  const size = square * AVATAR_SIZE;
  const last = useRef<number>(undefined);

  function touch(x: number, y: number, down: boolean) {
    const cell = cellUnder(x, y, size);
    const from = down ? undefined : last.current;
    if (!down && (from === undefined || from === cell)) return;
    last.current = cell;
    onDraw(from, cell);
  }

  function lift() {
    last.current = undefined;
    onLift();
  }

  const draw = usePanGesture({
    // Before the page scrolls or the panel closes
    minDistance: 1,
    maxPointers: 1,
    onBegin: ({ x, y }) => {
      "worklet";
      scheduleOnRN(touch, x, y, true);
    },
    onUpdate: ({ x, y }) => {
      "worklet";
      scheduleOnRN(touch, x, y, false);
    },
    onFinalize: () => {
      "worklet";
      scheduleOnRN(lift);
    },
  });

  const lines = Array.from(
    { length: AVATAR_SIZE - 1 },
    (_, i) => `M${(i + 1) * square} 0V${size}M0 ${(i + 1) * square}H${size}`
  ).join("");

  return (
    <View onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)} style={styles.room}>
      <GestureDetector gesture={draw}>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel="your picture, drawn by touch"
          style={[
            styles.board,
            { width: size, height: size, borderRadius: radius, backgroundColor: colors.muted },
          ]}
        >
          <Svg width={size} height={size}>
            {avatarRuns(cells).map((run) => (
              <Rect
                key={`${run.x}-${run.y}`}
                x={run.x * square}
                y={run.y * square}
                width={run.width * square}
                height={square}
                fill={AVATAR_COLORS[run.colour]}
              />
            ))}
            <Path d={lines} stroke={colors.border} strokeWidth={StyleSheet.hairlineWidth} />
          </Svg>
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  room: { alignItems: "center" },
  board: { overflow: "hidden" },
});
