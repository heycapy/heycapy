import {
  CONTROL_SIZE,
  DEFAULT_THEME,
  GEMINI_DEFAULT_MODEL,
  BUCKET_SORT,
  HAND,
  LOOK,
  TEXT_SIZE,
  TICK_SOUND_OFF,
  type TranscriptionProvider,
} from "@/constants";
import type {
  BucketSort,
  ControlSize,
  Hand,
  Look,
  TextSize,
  TickSound,
} from "@/components/looks/constants";
import { SOUND_IDS, SOUNDS } from "@/lib/sounds";

export const LABEL = "text-foreground font-ui text-xs font-medium";
export const HINT = "text-muted-foreground font-ui text-2xs leading-tight";

export const SUBHEAD = "text-muted-foreground font-ui text-2xs";
export const MUTED = "text-muted-foreground font-ui text-xs";
export const INPUT =
  "border-b border-border w-full bg-transparent py-1.5 font-ui text-xs outline-none placeholder:text-muted-foreground/50 focus:border-foreground disabled:opacity-50";

export const SECTION = "text-foreground font-ui text-xs font-semibold section-case";
export const BOX = "rounded-control border-border box flex flex-col gap-4";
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
  "[&_button[aria-pressed=false]]:text-(--button-accent)",
  "[&_button[aria-pressed=false]:hover]:text-foreground",
].join(" ");

export const THEMES = [
  { id: "capy", label: "capy", bg: "#fdf6e3", fg: "#2c1f0e", accent: "#7c4b2a" },
  { id: "light", label: "light", bg: "#ffffff", fg: "#0a0a0a", accent: "#171717" },
  { id: "dark", label: "dark", bg: "#0a0a0a", fg: "#fafafa", accent: "#fafafa" },
  { id: "gruvbox", label: "gruvbox", bg: "#282828", fg: "#ebdbb2", accent: "#d79921" },
  { id: "gruvbox-light", label: "gruvbox light", bg: "#fbf1c7", fg: "#3c3836", accent: "#8b5b0f" },
  { id: "gruvbox-dark-2", label: "gruvbox dark", bg: "#1d1816", fg: "#d6c7a9", accent: "#c49331" },
  { id: "terminal", label: "terminal", bg: "#000000", fg: "#00ff41", accent: "#00ff41" },
  { id: "everforest-dark", label: "everforest", bg: "#2d353b", fg: "#d3c6aa", accent: "#a7c080" },
  { id: "tokyonight", label: "tokyo night", bg: "#1a1b26", fg: "#c0caf5", accent: "#7aa2f7" },
  { id: "rosepine", label: "rosé pine dawn", bg: "#faf4ed", fg: "#464261", accent: "#79668e" },
  { id: "rosepine-dark", label: "rosé pine", bg: "#191724", fg: "#e0def4", accent: "#c4a7e7" },
  { id: "nord", label: "nord", bg: "#2e3440", fg: "#d8dee9", accent: "#88c0d0" },
  { id: "dracula", label: "dracula", bg: "#282a36", fg: "#f8f8f2", accent: "#ff79c6" },
  { id: "solarized-dark", label: "solarized", bg: "#002b36", fg: "#eee8d5", accent: "#3faaa2" },
  { id: "catppuccin-mocha", label: "catppuccin", bg: "#1e1e2e", fg: "#cdd6f4", accent: "#74c7ec" },
  { id: "one-dark", label: "one dark", bg: "#282c34", fg: "#abb2bf", accent: "#61afef" },
  { id: "nightowl", label: "night owl", bg: "#011627", fg: "#d6deeb", accent: "#7fdbca" },
  { id: "midnight", label: "midnight", bg: "#000000", fg: "#999999", accent: "#8077bb" },
  { id: "kanagawa", label: "kanagawa", bg: "#1f1f28", fg: "#dcd7ba", accent: "#7e9cd8" },
  {
    id: "kanagawa-light",
    label: "kanagawa light",
    bg: "#f2ecbc",
    fg: "#545464",
    accent: "#46608d",
  },
  { id: "melange", label: "melange", bg: "#292522", fg: "#ece1d7", accent: "#ebc06d" },
] as const;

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

export const NOTIFICATION_SECTIONS = [
  "reminders",
  "email",
  "push",
  "ntfy",
  "telegram",
  "other apps",
] as const;
export type NotificationSection = (typeof NOTIFICATION_SECTIONS)[number];

// What the tab opens on while no channel works: push is the quickest to switch on
export const NO_CHANNEL_SECTION: NotificationSection = "push";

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
  { value: BUCKET_SORT.oldest, label: "oldest first" },
];

export const BUCKET_SORT_HINTS: Record<BucketSort, string> = {
  [BUCKET_SORT.custom]: "drag the tabs yourself",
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
  modern: "line icons, pill tabs and a floating add bar",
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
