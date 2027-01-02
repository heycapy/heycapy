import {
  CONTROL_SIZE,
  DEFAULT_THEME,
  GEMINI_DEFAULT_MODEL,
  BUCKET_SORT,
  HAND,
  BAR_ADD,
  BAR_BUCKET,
  LIST_BACKGROUND,
  LIST_COVER,
  LOOK,
  TEXT_SIZE,
  TICK_SOUND_OFF,
  type TranscriptionProvider,
} from "@/constants";
import type {
  BottomBar,
  BucketSort,
  ControlSize,
  Hand,
  ListBackground,
  ListCover,
  Look,
  TextSize,
  TickSound,
} from "@/components/looks/constants";
import { SOUND_IDS, SOUNDS } from "@/lib/sounds";

export const LABEL = "text-foreground font-ui text-sm";
// Above a bar of choices
export const GROUP_LABEL = "text-muted-foreground font-ui text-sm";
export const HINT = "text-muted-foreground font-ui text-xs leading-snug";

export const SUBHEAD = "text-muted-foreground font-ui text-2xs";
export const MUTED = "text-muted-foreground font-ui text-xs";
export const INPUT =
  "border-b border-border w-full bg-transparent py-1.5 font-ui text-sm outline-none placeholder:text-muted-foreground/50 focus:border-foreground disabled:opacity-50";

export const SECTION = "text-foreground font-ui text-sm font-semibold section-case";
export const BOX = "bg-foreground/6 rounded-panel flex flex-col gap-3 p-3.5";
export const USERNAME_CHECK_DEBOUNCE_MS = 400;
export const SETTINGS_PARTLY_LOADED = "can't reach heycapy, so some settings didn't load";
export const SETTINGS_NEEDS_CONNECTION =
  "tweaks need a connection to open. try again when you're back online.";
// every button in tweaks in the theme's accent so they read as buttons, without touching a picked option or tab
export const ACCENT_BUTTONS = [
  "[&_[data-variant=default]]:text-(--button-accent)",
  "[&_[data-variant=default]:hover]:text-foreground",
  "[&_[data-variant=destructive]]:text-(--button-accent)",
  "[&_[data-variant=destructive]:hover]:text-destructive",
  "[&_[data-variant=warning]]:text-(--button-accent)",
  "[&_[data-variant=warning]:hover]:text-warning",
  "[&_button[aria-pressed=false]:not([data-segment])]:text-(--button-accent)",
  "[&_button[aria-pressed=false]:not([data-segment]):hover]:text-foreground",
].join(" ");

export const THEMES = [
  {
    id: "gruvbox-dark-2",
    label: "gruvbox dark",
    bg: "#1d1816",
    fg: "#d6c7a9",
    accent: "#c49331",
    scheme: "dark",
  },
  {
    id: "capy-night",
    label: "capy night",
    bg: "#1f1710",
    fg: "#f0e3c8",
    accent: "#d19a66",
    scheme: "dark",
  },
  { id: "dark", label: "dark", bg: "#0a0a0a", fg: "#fafafa", accent: "#fafafa", scheme: "dark" },
  {
    id: "everforest-dark",
    label: "everforest",
    bg: "#2d353b",
    fg: "#e3cbad",
    accent: "#a7c080",
    scheme: "dark",
  },
  {
    id: "tokyonight",
    label: "tokyo night",
    bg: "#1a1b26",
    fg: "#c0caf5",
    accent: "#7aa2f7",
    scheme: "dark",
  },
  {
    id: "rosepine-dark",
    label: "rosé pine",
    bg: "#191724",
    fg: "#dfdef4",
    accent: "#c4a7e7",
    scheme: "dark",
  },
  { id: "nord", label: "nord", bg: "#2e3440", fg: "#d8dee9", accent: "#88c0d0", scheme: "dark" },
  {
    id: "dracula",
    label: "dracula",
    bg: "#282a36",
    fg: "#f8f8f2",
    accent: "#ff79c6",
    scheme: "dark",
  },
  {
    id: "solarized-dark",
    label: "solarized",
    bg: "#002b36",
    fg: "#eee8d5",
    accent: "#3faaa2",
    scheme: "dark",
  },
  {
    id: "catppuccin-mocha",
    label: "catppuccin",
    bg: "#1e1e2e",
    fg: "#cdd6f4",
    accent: "#74c7ec",
    scheme: "dark",
  },
  {
    id: "one-dark",
    label: "one dark",
    bg: "#282c34",
    fg: "#b0c4cf",
    accent: "#61afef",
    scheme: "dark",
  },
  {
    id: "nightowl",
    label: "night owl",
    bg: "#011627",
    fg: "#d6deeb",
    accent: "#7fdbca",
    scheme: "dark",
  },
  {
    id: "kanagawa",
    label: "kanagawa",
    bg: "#1f1f28",
    fg: "#dcd7ba",
    accent: "#7e9cd8",
    scheme: "dark",
  },
  {
    id: "terminal",
    label: "terminal",
    bg: "#000000",
    fg: "#00ff41",
    accent: "#00ff41",
    scheme: "dark",
  },
  {
    id: "midnight",
    label: "midnight",
    bg: "#000000",
    fg: "#a4a5a4",
    accent: "#8077bb",
    scheme: "dark",
  },
  {
    id: "gruvbox-light",
    label: "gruvbox light",
    bg: "#fbf1c7",
    fg: "#3c3836",
    accent: "#8b5b0f",
    scheme: "light",
  },
  { id: "capy", label: "capy", bg: "#fdf6e3", fg: "#2c1f0e", accent: "#7c4b2a", scheme: "light" },
  { id: "light", label: "light", bg: "#ffffff", fg: "#0a0a0a", accent: "#171717", scheme: "light" },
  {
    id: "everforest-light",
    label: "everforest light",
    bg: "#fdf6e3",
    fg: "#434c5b",
    accent: "#667401",
    scheme: "light",
  },
  {
    id: "tokyonight-day",
    label: "tokyo night day",
    bg: "#e1e2e7",
    fg: "#073f8e",
    accent: "#215aa8",
    scheme: "light",
  },
  {
    id: "rosepine",
    label: "rosé pine dawn",
    bg: "#faf4ed",
    fg: "#464261",
    accent: "#79668e",
    scheme: "light",
  },
  {
    id: "nord-light",
    label: "nord light",
    bg: "#eceff4",
    fg: "#2e3440",
    accent: "#4d6a8d",
    scheme: "light",
  },
  {
    id: "alucard",
    label: "alucard",
    bg: "#fffbeb",
    fg: "#1f1f1f",
    accent: "#a3144d",
    scheme: "light",
  },
  {
    id: "solarized-light",
    label: "solarized light",
    bg: "#fdf6e3",
    fg: "#3f474b",
    accent: "#1e746d",
    scheme: "light",
  },
  {
    id: "catppuccin-latte",
    label: "catppuccin latte",
    bg: "#eff1f5",
    fg: "#41445f",
    accent: "#177282",
    scheme: "light",
  },
  {
    id: "one-light",
    label: "one light",
    bg: "#fafafa",
    fg: "#383a42",
    accent: "#3767d0",
    scheme: "light",
  },
  {
    id: "light-owl",
    label: "light owl",
    bg: "#fbfbfb",
    fg: "#403f53",
    accent: "#1f7870",
    scheme: "light",
  },
  {
    id: "kanagawa-light",
    label: "kanagawa light",
    bg: "#f2ecbc",
    fg: "#3e3c44",
    accent: "#46608d",
    scheme: "light",
  },
  {
    id: "terminal-light",
    label: "terminal light",
    bg: "#f2f5ee",
    fg: "#00580e",
    accent: "#007a22",
    scheme: "light",
  },
  {
    id: "midday",
    label: "midday",
    bg: "#ffffff",
    fg: "#4a4a4a",
    accent: "#6357a8",
    scheme: "light",
  },
] as const;

// What someone who still has a removed theme gets
export const REPLACED_THEMES: Record<string, string> = {
  gruvbox: DEFAULT_THEME,
  melange: DEFAULT_THEME,
};

export type ThemeScheme = (typeof THEMES)[number]["scheme"];
export const THEME_SCHEME_OPTIONS: { value: ThemeScheme; label: string }[] = [
  { value: "dark", label: "dark" },
  { value: "light", label: "light" },
];

export const THEME_GRID_COLUMNS = 7;
export const THEME_GRID_CLASS = "grid-cols-7";

export const ARROW_STEP: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -THEME_GRID_COLUMNS,
  ArrowDown: THEME_GRID_COLUMNS,
};

export type UserTone = "chill" | "professional" | "motivational" | "rude_funny" | "custom";
export type AIProvider = "ollama" | "openai" | "anthropic" | "groq" | "gemini";
// a saved key stays when switching to heycapy ai
export type AISource = "heycapy" | "own";
export const AI_SOURCE_OPTIONS: { value: AISource; label: string }[] = [
  { value: "heycapy", label: "heycapy ai" },
  { value: "own", label: "your own key" },
];

// In the order of the first page, which has the account above them and signing out below
export const TWEAKS_GROUPS = [
  ["look", "bottom bar", "general", "keyboard"],
  ["reminders", "capy"],
  ["join a bucket", "archived", "trash"],
  ["what's new", "getting started", "feedback"],
  ["system"],
] as const;
// Opened from the reminders page
export const CHANNEL_PAGES = ["push", "email", "ntfy", "telegram", "other apps"] as const;
// Opened from the capy page
export const CAPY_PAGES = ["ai", "credits"] as const;
export type ListedPage = (typeof TWEAKS_GROUPS)[number][number];
export type ChannelPage = (typeof CHANNEL_PAGES)[number];
export type TweaksPage = ListedPage | ChannelPage | (typeof CAPY_PAGES)[number] | "account";

export const PAGE_BEFORE: Partial<Record<TweaksPage, TweaksPage>> = {
  push: "reminders",
  email: "reminders",
  ntfy: "reminders",
  telegram: "reminders",
  "other apps": "reminders",
  ai: "capy",
  credits: "capy",
};

export const CONTROL_SIZE_OPTIONS: { value: ControlSize; label: string }[] = [
  { value: CONTROL_SIZE.small, label: "small" },
  { value: CONTROL_SIZE.medium, label: "medium" },
  { value: CONTROL_SIZE.large, label: "large" },
];

export const TICK_SOUND_OPTIONS: { value: TickSound; label: string }[] = [
  { value: TICK_SOUND_OFF, label: "off" },
  ...SOUND_IDS.map((id) => ({ value: id, label: SOUNDS[id].label })),
];

export const TEXT_SIZE_OPTIONS: { value: TextSize; label: string }[] = [
  { value: TEXT_SIZE.default, label: "default" },
  { value: TEXT_SIZE.large, label: "large" },
  { value: TEXT_SIZE.larger, label: "larger" },
];

export const LIST_COVER_OPTIONS: { value: ListCover; label: string }[] = [
  { value: LIST_COVER.clear, label: "clear" },
  { value: LIST_COVER.soft, label: "soft" },
  { value: LIST_COVER.solid, label: "solid" },
];

export const LIST_BACKGROUND_OPTIONS: { value: ListBackground; label: string }[] = [
  { value: LIST_BACKGROUND.none, label: "none" },
  { value: LIST_BACKGROUND.dots, label: "dots" },
  { value: LIST_BACKGROUND.grid, label: "grid" },
];

export const BAR_BUCKET_OPTIONS: { value: BottomBar["barBucket"]; label: string }[] = [
  { value: BAR_BUCKET.icon, label: "icon" },
  { value: BAR_BUCKET.name, label: "name" },
  { value: BAR_BUCKET.wide, label: "wide" },
];

export const BAR_ADD_OPTIONS: { value: BottomBar["barAdd"]; label: string }[] = [
  { value: BAR_ADD.small, label: "small" },
  { value: BAR_ADD.wide, label: "wide" },
];

export const HAND_OPTIONS: { value: Hand; label: string }[] = [
  { value: HAND.right, label: "right-handed" },
  { value: HAND.left, label: "left-handed" },
];

export const HAND_BLURB: Record<Hand, string> = {
  right: "the add button and side panels sit on the right",
  left: "the add button and side panels sit on the left",
};

export const BUCKET_SORT_OPTIONS: { value: BucketSort; label: string }[] = [
  { value: BUCKET_SORT.custom, label: "custom" },
  { value: BUCKET_SORT.alpha, label: "a to z" },
  { value: BUCKET_SORT.oldest, label: "oldest" },
];

export const BUCKET_SORT_HINTS: Record<BucketSort, string> = {
  [BUCKET_SORT.custom]: "hold a bucket in the list and drag it",
  [BUCKET_SORT.alpha]: "by name, new buckets slot in by themselves",
  [BUCKET_SORT.oldest]: "the order you made them, newest at the end",
};

export const LOOK_OPTIONS: { value: Look; label: string }[] = [
  { value: LOOK.original, label: "original" },
  { value: LOOK.modern, label: "modern" },
];

export const FIRST_RUN_STEP = {
  look: "look",
  theme: "theme",
  hand: "hand",
  notifications: "notifications",
  done: "done",
} as const;
export type FirstRunStep = (typeof FIRST_RUN_STEP)[keyof typeof FIRST_RUN_STEP];
// The numbered steps; the done screen after them has no number
export const FIRST_RUN_STEPS: readonly FirstRunStep[] = [
  FIRST_RUN_STEP.look,
  FIRST_RUN_STEP.theme,
  FIRST_RUN_STEP.hand,
  FIRST_RUN_STEP.notifications,
];

// A short list in this order, dark themes then light ones; the rest are in tweaks
export const FIRST_RUN_THEME_IDS: readonly string[] = [
  DEFAULT_THEME,
  "dark",
  "tokyonight",
  "rosepine-dark",
  "nord",
  "catppuccin-mocha",
  "light",
  "capy",
  "gruvbox-light",
];

export const LOOK_BLURB: Record<Look, string> = {
  original: "pixel icons and [bracketed] buttons",
  modern: "line icons and rounded buttons",
};

export const TONE_OPTIONS: { value: UserTone; label: string }[] = [
  { value: "chill", label: "chill" },
  { value: "professional", label: "professional" },
  { value: "motivational", label: "motivational" },
  { value: "custom", label: "custom" },
];

// NOTE: will have someone of my tones i enjoyed testing
export const FAVORITE_TONE_OPTIONS: { value: UserTone; label: string }[] = [
  { value: "rude_funny", label: "rude & funny" },
];

export const PROVIDER_OPTIONS: { value: AIProvider; label: string }[] = [
  { value: "ollama", label: "ollama" },
  { value: "openai", label: "openai" },
  { value: "anthropic", label: "anthropic" },
  { value: "groq", label: "groq" },
  { value: "gemini", label: "gemini" },
];

export const PROVIDER_DEFAULT_MODELS: Record<AIProvider, string> = {
  ollama: "llama3.2",
  openai: "gpt-4o",
  anthropic: "claude-sonnet-4-6",
  groq: "openai/gpt-oss-120b",
  gemini: GEMINI_DEFAULT_MODEL,
};

export type { TranscriptionProvider } from "@/constants";
export { TRANSCRIPTION_DEFAULT_MODELS } from "@/constants";

export const TRANSCRIPTION_PROVIDER_OPTIONS: { value: TranscriptionProvider; label: string }[] = [
  { value: "groq", label: "groq" },
  { value: "openai", label: "openai" },
  { value: "gemini", label: "gemini" },
];

export const TELEGRAM_QR_SIZE = 144;

export const DEFAULT_QUIET_FROM = "22:00";
export const DEFAULT_QUIET_TO = "07:00";
