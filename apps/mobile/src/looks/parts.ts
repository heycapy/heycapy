import type { TextStyle } from "react-native";
import type { IconSetId } from "@/components/icons";
import { BAR_HEIGHT, FONT_SIZE } from "@/theme/constants";
import { FONT } from "@/theme/fonts";
import type { Look } from "./constants";

// A look is a bundle of parts; components read a part, never the look's name
export type LookParts = {
  font: { regular: TextStyle; strong: TextStyle };
  display: TextStyle;
  heading: TextStyle;
  textButton: "bracketed" | "plain";
  tickBox: "pixel" | "round";
  iconSet: IconSetId;
  selected: "inverted" | "muted";
  sectionCase: "uppercase" | "none";
  radius: number;
  barRadius: number;
};

export const LOOK_PARTS: Record<Look, LookParts> = {
  original: {
    font: FONT.mono,
    display: FONT.pixel,
    heading: { ...FONT.pixel, fontSize: 24 },
    textButton: "bracketed",
    tickBox: "pixel",
    iconSet: "pixel",
    selected: "inverted",
    sectionCase: "uppercase",
    radius: 0,
    barRadius: 0,
  },
  modern: {
    font: FONT.sans,
    display: FONT.sans.regular,
    heading: { ...FONT.sans.strong, fontSize: FONT_SIZE.heading },
    textButton: "plain",
    tickBox: "round",
    iconSet: "line",
    selected: "muted",
    sectionCase: "none",
    radius: 8,
    barRadius: BAR_HEIGHT / 2,
  },
};
