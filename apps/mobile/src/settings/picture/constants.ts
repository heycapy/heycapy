export const PICTURE_TOOLS = ["pencil", "fill", "eraser"] as const;
export type PictureTool = (typeof PICTURE_TOOLS)[number];
export const UNDO_LIMIT = 100;
export const BOARD_MAX_SIZE = 320;
export const START_SIZE = 48;
// In the order of the palette
export const COLOUR_NAMES = [
  "black",
  "white",
  "dark grey",
  "light grey",
  "light skin",
  "medium skin",
  "dark skin",
  "brown",
  "red",
  "orange",
  "yellow",
  "green",
  "teal",
  "blue",
  "purple",
  "pink",
] as const;
