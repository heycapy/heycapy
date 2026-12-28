// The web app's default theme (gruvbox dark)
export const COLORS = {
  background: "#1d1816",
  foreground: "#d6c7a9",
  card: "#26211c",
  muted: "#38332e",
  raised: "#574e44",
  mutedForeground: "#bda976",
  primary: "#c49331",
  primaryForeground: "#26211c",
  // See-through, so they suit whatever they lie on
  primarySoft: "#c4933133",
  primarySoftForeground: "#e0ab45",
  destructive: "#e17575",
  destructiveSoft: "#e1757524",
  border: "#3e3832",
} as const;

// By a bucket's colorIndex
export const BUCKET_COLORS = ["#d22d2d", "#59a136", "#3f84a6", "#a659a6", "#d05e25"] as const;

export const SPACE = { small: 8, medium: 16, large: 24 } as const;
// Apple's smallest comfortable tap target is 44
export const CONTROL_HEIGHT = 48;
// Around a tool's icon, taken off again where the icon has to line up with text above it
export const TOOL_PADDING = 12;
export const BAR_HEIGHT = 56;
export const PILL_HEIGHT = 36;
// Parts of the screen a long drawer rests at
export const DRAWER_HEIGHTS = [0.6, 1];
export const MAX_FORM_WIDTH = 384;
export const FONT_SIZE = { small: 14, body: 17, title: 22, heading: 32 } as const;
