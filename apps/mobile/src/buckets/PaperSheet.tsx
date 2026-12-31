import { useMemo } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import Svg, { Path } from "react-native-svg";
import { SPACE } from "@/theme/constants";
import { useColors } from "@/theme/ThemeProvider";
import type { Pattern } from "./constants";
import { paperPath } from "./paper-path";

const DOT = 2;

type PaperSheetProps = { pattern: Pattern; cell: number; left?: number };

// Fills what it is in. Starts with half a square, so the text of a row is in the middle of it
export function PaperSheet({ pattern, cell, left = SPACE.medium }: PaperSheetProps) {
  const { gridLine, dot } = useColors();
  const { width, height } = useWindowDimensions();
  const path = useMemo(
    () => paperPath(pattern, { width, height: height + 2 * cell, cell, left, top: cell / 2 }),
    [pattern, width, height, cell, left]
  );
  // The key makes a new shape for each pattern: on iOS a reused one keeps the dashes of the dots
  return (
    <Svg key={pattern} pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pattern === "grid" ? (
        <Path d={path} stroke={gridLine} strokeWidth={1} />
      ) : (
        <Path
          d={path}
          stroke={dot}
          strokeWidth={DOT}
          strokeLinecap="round"
          strokeDasharray={[0.01, cell - 0.01]}
        />
      )}
    </Svg>
  );
}
