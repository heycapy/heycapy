import type { TextStyle } from "react-native";
import type { IconSetId } from "@/components/icons";
import { BAR_HEIGHT, FONT_SIZE, PILL_HEIGHT } from "@/theme/constants";
import { FONT } from "@/theme/fonts";
import type { Look } from "./constants";

// A look is a bundle of parts; components read a part, never the look's name
export type LookParts = {
  font: { regular: TextStyle; strong: TextStyle };
  display: TextStyle;
  heading: TextStyle;
  tickBox: "pixel" | "round";
  iconSet: IconSetId;
  selected: "inverted" | "muted";
  sectionCase: "uppercase" | "none";
  radius: number;
  barRadius: number;
  pillRadius: number;
  bubbleRadius: number;
};

export const LOOK_PARTS: Record<Look, LookParts> = {
  original: {
    font: FONT.mono,
    display: FONT.pixel,
    heading: { ...FONT.pixel, fontSize: 24 },
    tickBox: "pixel",
    iconSet: "pixel",
    selected: "inverted",
    sectionCase: "uppercase",
    radius: 0,
    barRadius: 0,
    pillRadius: 0,
    bubbleRadius: 0,
  },
  modern: {
    font: FONT.sans,
    display: FONT.sans.regular,
    heading: { ...FONT.sans.strong, fontSize: FONT_SIZE.heading },
    tickBox: "round",
    iconSet: "line",
    selected: "muted",
    sectionCase: "none",
    radius: 8,
    barRadius: BAR_HEIGHT / 2,
    pillRadius: PILL_HEIGHT / 2,
    bubbleRadius: 18,
  },
};
