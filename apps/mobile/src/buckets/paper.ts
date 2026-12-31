import { PixelRatio, useWindowDimensions } from "react-native";
import type { Pattern } from "./constants";
import { useListBackground } from "./list-background";

export type Paper = {
  pattern: Pattern;
  // How wide and tall a square is
  cell: number;
  // Puts a line of text, of any size, in one row of squares
  line: { lineHeight: number };
};

const CELL = 24;

// Squares grow with the text, and stay large enough for the box
export const cellSize = (fontScale: number): number =>
  PixelRatio.roundToNearestPixel(CELL * Math.max(1, fontScale));

export function usePaper(): Paper | null {
  const background = useListBackground();
  const { fontScale } = useWindowDimensions();
  if (background === "none") return null;
  const cell = cellSize(fontScale);
  // The phone makes line heights larger with its text size by itself
  return { pattern: background, cell, line: { lineHeight: cell / fontScale } };
}
