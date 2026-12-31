import type { Theme, ThemeId } from "./themes";

export const PHONE_THEMES = {
  dark: "gruvbox-dark-2",
  light: "gruvbox-light",
} as const satisfies Record<Theme["scheme"], ThemeId>;
export const SCHEMES = ["dark", "light"] as const satisfies readonly Theme["scheme"][];
// The one theme that stays, while the app doesn't match the phone
export const THEME_STORAGE_KEY = "theme";
export const SCHEME_THEMES_STORAGE_KEY = "scheme-themes";

// By an avatar's palette code
export const AVATAR_COLORS = [
  "#1a1a1a",
  "#f5f5f5",
  "#5c5c5c",
  "#a8a8a8",
  "#f6d2b4",
  "#d9a066",
  "#8d5524",
  "#5a3820",
  "#d93a3a",
  "#f08a24",
  "#f5d03b",
  "#4caf50",
  "#2bb3a6",
  "#3a6fd9",
  "#8a4fd1",
  "#f27cb0",
] as const;

export const SPACE = { small: 8, medium: 16, large: 24 } as const;
// Apple's smallest comfortable tap target is 44
export const CONTROL_HEIGHT = 48;
// Around a tool's icon, taken off again where the icon has to line up with text above it
export const TOOL_PADDING = 12;
export const BAR_HEIGHT = 48;
export const TOP_BUTTON_SIZE = 44;
// Round ends on anything up to 56 tall
export const BAR_RADIUS = 28;
export const PILL_HEIGHT = 36;
// Parts of the screen a long drawer rests at
export const DRAWER_HEIGHTS = [0.6, 1];
// What Material gives its own
export const ANDROID_DRAWER_RADIUS = 28;
export const MAX_FORM_WIDTH = 384;
export const FONT_SIZE = { small: 14, body: 17, title: 22, heading: 32 } as const;
