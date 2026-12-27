import type { TextStyle } from "react-native";
import { FONT } from "@/theme/fonts";
import type { Look } from "./constants";

// A look is a bundle of parts; components read a part, never the look's name
export type LookParts = {
  font: { regular: TextStyle; strong: TextStyle };
  textButton: "bracketed" | "plain";
  selected: "inverted" | "muted";
  sectionCase: "uppercase" | "none";
  radius: number;
};

export const LOOK_PARTS: Record<Look, LookParts> = {
  original: {
    font: FONT.mono,
    textButton: "bracketed",
    selected: "inverted",
    sectionCase: "uppercase",
    radius: 0,
  },
  modern: {
    font: FONT.sans,
    textButton: "plain",
    selected: "muted",
    sectionCase: "none",
    radius: 8,
  },
};
