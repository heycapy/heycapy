import { SOUND_IDS, type SoundId } from "@/lib/sounds";

export const APP_NAME = "HeyCapy";
export const APP_DOMAIN = "heycapy.xyz";
export const APP_EMAIL_FROM = `${APP_NAME} <noreply@${APP_DOMAIN}>`;
export const APP_TAGLINE = "a capy to help you with your day.";

export const JWT_SECRET_MIN_LENGTH = 32;
export const SECRET_PLACEHOLDER_PREFIX = "change-me";

// Indexed like Date.getDay(): 0 = Sunday
export const WEEKDAY_NAMES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export const WEEKDAY_SHORT_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const QUICK_DATES = [
  { label: "due today", days: 0 },
  { label: "due tomorrow", days: 1 },
  { label: "due next week", days: 7 },
] as const;
export const DATE_SHORTCUTS = [
  { label: "today", days: 0 },
  { label: "tomorrow", days: 1 },
  { label: "next week", days: 7 },
] as const;
// An item's row says "in 2d" in the normal text colour up to here, muted after
export const DUE_NEAR_DAYS = 2;
// Within this many days the row names the weekday, further out the date
export const DUE_WEEKDAY_DAYS = 6;
export const WORK_WEEK = [1, 2, 3, 4, 5];
export const LAST_DAY_OF_MONTH = 31;
export const TRASH_RETENTION_DAYS = 30;
// A device that was away longer than this downloads everything again, it can no longer be told what was deleted
export const TOMBSTONE_RETENTION_DAYS = 90;
export const PUSH_MAX_MUTATIONS = 100;
export const PUSH_MAX_BYTES = 1_000_000;
export const PULL_DEFAULT_LIMIT = 500;
export const PULL_MAX_LIMIT = 1000;
export const SYNC_PROTOCOL_VERSION = 1;
export const SYNC_MIN_PROTOCOL_VERSION = 1;
export const SYNC_SCHEMA_VERSION = 1;
export const SYNC_PROTOCOL_HEADER = "x-sync-protocol";
export const TODAY_FETCH_AHEAD_DAYS = 1;
export const SEARCH_RESULTS_MAX = 50;

// Dates typed into an item's title
// Short day names that are also everyday words ("sat exam", "sun cream"), typed alone they're left as text
export const TITLE_DATE_AMBIGUOUS_WORDS = ["sat", "sun", "wed", "now"];
// Removed with the date so "pay rent by friday" becomes "pay rent"
export const TITLE_DATE_LEAD_WORDS = ["by", "on", "at", "due", "before"];
// A time of day given in words, the date library's time for it is kept
export const TITLE_DATE_TIME_WORDS = /\b(morning|afternoon|evening|tonight|night)\b/i;
// The library's "morning" is 6am, ours matches the 9am a picked date starts at
export const TITLE_DATE_MORNING = /\bmorning\b/i;
export const TITLE_DATE_MORNING_HOUR = 9;

export const OG_COLORS = {
  background: "#1d1816",
  foreground: "#d6c7a9",
  muted: "#bda675",
} as const;

// Emails, the capy theme, as hex because mail clients ignore CSS variables
export const EMAIL_COLORS = {
  page: "#fdf6e3",
  card: "#fffcf4",
  border: "#e8dcc0",
  text: "#2c1f0e",
  muted: "#8a7a63",
  accent: "#7c4b2a",
  panel: "#f5ecd6",
} as const;

// External API base URLs
export const TELEGRAM_API_BASE = "https://api.telegram.org";
export const TELEGRAM_LINK_BASE = "https://t.me";
export const ON_THIS_DAY_API_BASE = "https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected";
export const ON_THIS_DAY_TIMEOUT_MS = 3000;
// Per AI call, the SDKs give up at the same time, so a rate limit shows as itself, not as a timeout
export const AI_REQUEST_TIMEOUT_MS = 30_000;
export const OLLAMA_REQUEST_TIMEOUT_MS = 120_000;

export const AI_MAX_OUTPUT_TOKENS = 4096;
export const AI_KEY_CHECK_TIMEOUT_MS = 15_000;
export const AI_TIMEOUT_ERROR = "The AI provider didn't answer in time. Try again.";
export const NO_AI_ERROR = "no ai is set up yet. add your own key or ollama url in tweaks → ai.";
// model calls per answer so a runaway chain of tools can't cost many times its credit
export const AGENT_MAX_ROUNDS = 5;
// how long a delete asked for by capy waits for the user to say yes in a later message
export const DELETE_CONFIRM_TTL_MS = 5 * 60 * 1000;
export const AGENT_STOPPED_REPLY = `I stopped here since one message can take at most ${AGENT_MAX_ROUNDS} steps. Say "go on" to finish the rest.`;
// How many chat messages may follow the summary before older ones are folded into it
export const AI_COMPACT_THRESHOLD_MIN = 10;
export const AI_COMPACT_THRESHOLD_MAX = 500;
// only on a hosted server for answers on our ai and placeholder amounts until real prices exist
export const CREDITS_FREE_GRANT = 15;
// what a pack buys, the payment provider's product id for each lives in the environment since test and live differ
export const CREDIT_PACKS = {
  pack_5: { usd: 5, credits: 600, productEnv: "DODO_PRODUCT_ID_PACK_5" },
  pack_10: { usd: 10, credits: 1400, productEnv: "DODO_PRODUCT_ID_PACK_10" },
} as const;
export type CreditPackId = keyof typeof CREDIT_PACKS;
export const CREDIT_PACK_IDS = Object.keys(CREDIT_PACKS) as [CreditPackId, ...CreditPackId[]];
export const BILLING_PROVIDER = "dodo";
export const PRICING_URL = `https://${APP_DOMAIN}/pricing`;
export const REFUNDS_URL = `https://${APP_DOMAIN}/refunds`;
export const EMAIL_GUIDE_URL = `https://${APP_DOMAIN}/guides/email`;
// Dodo sends the buyer back with these in the address, and they are cleared once read
export const CHECKOUT_RETURN_PARAMS = ["status", "payment_id", "email", "session_id"] as const;
// the status Dodo puts in the address on the way back; anything else means it is still settling
export const CHECKOUT_STATUS_SUCCEEDED = "succeeded";
export const CHECKOUT_STATUS_FAILED = "failed";
export const CHECKOUT_STATUS_EXPIRED = "expired";
// the balance is looked at again at these seconds while the webhook is on its way
export const CHECKOUT_BALANCE_RECHECK_SECONDS = [0, 3, 6, 10, 15, 25];
export const OUT_OF_CREDITS_BUY_ERROR =
  "You're out of capy credits. Buy more in tweaks → credits, or add your own AI key to keep chatting.";
export const CREDITS_PER_MESSAGE = 1;
export const CREDITS_ADMIN_MAX_CHANGE = 100_000;
export const CREDITS_NOTE_MAX_LENGTH = 200;
export const CREDITS_ROWS_SHOWN = 30;
export const CREDITS_RECENT_DAYS = 30;

export const CREDITS_LOW_LEFT = 10;
export const OUT_OF_CREDITS_ERROR =
  "You're out of capy credits. Add your own AI key in tweaks → ai to keep chatting.";
// Safari holds back the first 1 KB of a streamed response, which would hide the first status lines
export const CHAT_STREAM_PADDING = " ".repeat(1024) + "\n";
export const GROQ_API_BASE = "https://api.groq.com/openai/v1";
export const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/openai/";
// the gemini native api takes browser webm and mp4 recordings as they are unlike the openai compatible one
export const GEMINI_NATIVE_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
export const GEMINI_DEFAULT_MODEL = "gemini-3.5-flash-lite";
export const AI_PROVIDERS = ["ollama", "openai", "anthropic", "groq", "gemini"] as const;
export type AIProviderName = (typeof AI_PROVIDERS)[number];
export const TRANSCRIPTION_PROVIDERS = ["groq", "openai", "gemini"] as const;
export type TranscriptionProvider = (typeof TRANSCRIPTION_PROVIDERS)[number];
export const TRANSCRIPTION_DEFAULT_MODELS: Record<TranscriptionProvider, string> = {
  groq: "whisper-large-v3-turbo",
  openai: "whisper-1",
  gemini: GEMINI_DEFAULT_MODEL,
};
export const VOICE_MAX_SECONDS = 120;
// shorter than this is a tap, not speech
export const VOICE_MIN_MS = 800;
// two minutes of safari aac at 128 kbps with room to spare
export const VOICE_MAX_BYTES = 3 * 1024 * 1024;
export const VOICE_TOO_LONG_ERROR = "Recordings can be up to 2 minutes.";
// titles longer than this are sentences not names
export const VOICE_HINT_ITEMS = 20;
export const VOICE_HINT_MAX_LENGTH = 60;

export const WHISPER_PROMPT_MAX_LENGTH = 600;
export const VOICE_NO_SPEECH_ERROR = "Nothing was heard. Try again a bit closer to the mic.";

// Default service URLs
export const OLLAMA_DEFAULT_URL = "https://ollama.yourdomain.com";
export const NTFY_DEFAULT_URL = "https://ntfy.sh";

export const LOOK = {
  original: "original",
  modern: "modern",
} as const;

export const LOOKS = [LOOK.original, LOOK.modern] as const;

export const DEFAULT_LOOK = LOOK.original;
export const DEFAULT_THEME = "gruvbox-dark-2";

export const CONTROL_SIZE = {
  small: "small",
  medium: "medium",
  large: "large",
} as const;

export const CONTROL_SIZES = [CONTROL_SIZE.small, CONTROL_SIZE.medium, CONTROL_SIZE.large] as const;

export const TICK_SOUND_OFF = "off";

export const TICK_SOUNDS = [TICK_SOUND_OFF, ...SOUND_IDS] as const;

export const DEFAULT_TICK_SOUND: SoundId = "chime";

export const TEXT_SIZE = {
  default: "default",
  large: "large",
  larger: "larger",
} as const;

export const TEXT_SIZES = [TEXT_SIZE.default, TEXT_SIZE.large, TEXT_SIZE.larger] as const;

export const HAND = {
  right: "right",
  left: "left",
} as const;

export const HANDS = [HAND.right, HAND.left] as const;

// Quick date chips in the simple view: today's slots still at least this far ahead are offered
export const ADD_DATE_LEAD_MINUTES = 60;
export const ADD_DATE_TODAY_SLOTS = [
  { id: "afternoon", label: "this afternoon", hour: 14 },
  { id: "tonight", label: "tonight", hour: 20 },
] as const;
export const ADD_DATE_TOMORROW = { id: "tomorrow", label: "tomorrow", hour: 9 } as const;
export const ADD_DATE_LATE_TOMORROW = [
  { id: "tomorrow-morning", label: "tomorrow morning", hour: 9 },
  { id: "tomorrow-afternoon", label: "tomorrow afternoon", hour: 14 },
] as const;
export const ADD_DATE_CUSTOM = "custom";

export const BUCKET_SORT = {
  custom: "custom",
  alpha: "alpha",
  oldest: "oldest",
} as const;

export const BUCKET_SORTS = [BUCKET_SORT.custom, BUCKET_SORT.alpha, BUCKET_SORT.oldest] as const;

export const ITEM_STATUS = {
  active: "active",
  completed: "completed",
  missed: "missed",
} as const;

// "missed" is only ever set by the scheduler
export const SETTABLE_ITEM_STATUSES: readonly string[] = [
  ITEM_STATUS.active,
  ITEM_STATUS.completed,
];

export const REMOVED_ON_HOLD_STATUS = "on hold";

// No longer open: done, or a repeating occurrence that passed without being done
export const CLOSED_ITEM_STATUSES: readonly string[] = [ITEM_STATUS.completed, ITEM_STATUS.missed];

export function isClosedStatus(status: string): boolean {
  return CLOSED_ITEM_STATUSES.includes(status);
}

// Sent by /api/events when a connection opens, carrying the server's NEXT_DEPLOYMENT_ID
export const SERVER_VERSION_EVENT = "version";

// The words capy's tools take for an assignee besides a member's name
export const CAPY_ASSIGNEE = { me: "me", everyone: "everyone" } as const;

export const WEBHOOK_KEY_PREFIX = "hc_live_";
// Telegram command limit
export const TELEGRAM_ALIAS_MAX_LENGTH = 32;
export const WEBHOOK_KEY_MASK = WEBHOOK_KEY_PREFIX + "•".repeat(32);

// Aliases must not shadow these
export const TELEGRAM_RESERVED_COMMANDS = [
  "start",
  "add",
  "help",
  "buckets",
  "list",
  "list_items",
  "due",
  "overdue",
] as const;

// Item / bucket field limits
// Shown in the item dialog: someone else deleted the item, or the owner removed this person
export const ITEM_GONE_ERROR = "this item was deleted, or you're no longer in its bucket";
export const NOT_A_MEMBER_ERROR = "That person isn't in this bucket";
export const UNKNOWN_CLOCK_ERROR = "That timezone doesn't exist";
export const INVALID_STATUS_ERROR = "Invalid status";
export const ITEM_TITLE_MAX_LENGTH = 500;
// Shown in the app as notes
export const ITEM_DESCRIPTION_MAX_LENGTH = 2000;
export const BUCKET_ORDER_MAX = 500;
export const BUCKET_NAME_MAX_LENGTH = 100;
export const DUPLICATE_BUCKET_NAME_ERROR = "A bucket with this name already exists.";
export const FIELD_LABEL_MAX_LENGTH = 100;
export const STATUS_NAME_MAX_LENGTH = 50;

// Settings field limits
export const CAPY_NAME = "capy";
export const CUSTOM_PROMPT_MAX_LENGTH = 1000;
export const CUSTOM_PROMPT_REQUIRED_ERROR = "Write a custom prompt, or pick another tone";
export const CUSTOM_PROMPT_REJECTED_ERROR =
  "That custom prompt can't be used. Keep it to a way of speaking, and keep it friendly.";

export const AI_MODEL_MAX_LENGTH = 500;
export const SETTINGS_URL_MAX_LENGTH = 500;
export const SETTINGS_API_KEY_MAX_LENGTH = 500;

export const NTFY_TOPIC_MAX_LENGTH = 100;
export const TIMEZONE_MAX_LENGTH = 50;
export const WEBHOOK_NAME_MAX_LENGTH = 40;
export const MAX_OUTGOING_WEBHOOKS = 3;
export const DISCORD_CONTENT_MAX_LENGTH = 2000;
export const WEBHOOK_SECRET_PREFIX = "whsec_";
export const WEBHOOK_SECRET_MASK = WEBHOOK_SECRET_PREFIX + "•".repeat(24);
export const TELEGRAM_CHAT_ID_MAX_LENGTH = 50;

// One-time link that connects a Telegram chat to an account
export const TELEGRAM_LINK_TTL_MS = 15 * 60 * 1000;

export const RELATIVE_DAY_NAMES: Record<number, string> = {
  [-1]: "yesterday",
  0: "today",
  1: "tomorrow",
};

export const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const SYSTEM_ERRORS_KEPT_MS = 14 * 24 * 60 * 60 * 1000;
export const SYSTEM_ERROR_MESSAGE_MAX = 2000;
export const SYSTEM_ERRORS_SHOWN = 50;
export const ADMIN_ALERT_TIMEOUT_MS = 15_000;
export const OUTGOING_TIMEOUT_MS = 15_000;
export const ADMIN_DIGEST_MAX_ERRORS = 30;
export const STACK_LINES_IN_ALERT = 12;
export const TELEGRAM_MESSAGE_MAX = 4000;

export const FEEDBACK_SUBJECT = "feedback from heycapy";
export const FEEDBACK_MAX_LENGTH = 1000;
export const FEEDBACK_PAGE_MAX_LENGTH = 300;
// The longest address email allows (RFC 5321)
export const FEEDBACK_EMAIL_MAX_LENGTH = 254;
export const FEEDBACK_LIMIT_WINDOW_MS = 60 * 60 * 1000;
export const FEEDBACK_LIMIT_PER_USER = 5;
export const FEEDBACK_LIMIT_PER_IP = 5;
// The site form needs no account, so a sender changing IPs is still stopped here
export const FEEDBACK_LIMIT_SITE_TOTAL = 30;

export const MOBILE_MEDIA_QUERY = "(max-width: 639px)";
export const BOTTOM_BAR_MEDIA_QUERY = "(max-width: 767px)";
export const SIDE_DOCK_MEDIA_QUERY = "(min-width: 1280px)";
export const SHEET_CLOSE_DRAG_PX = 100;
export const KEYBOARD_MIN_PX = 80;
export const SHEET_CLOSE_DRAG_VELOCITY = 500;

export const FOOTER_H = 50;

// Toasts sit just above the add bar so they never cover it or the tabs
export const TOAST_BOTTOM_OFFSET = 66;
export const TOAST_PHONE_BOTTOM_OFFSET = 88;
// a tall drawer pushes toasts up, but never closer to the top than this
export const TOAST_PHONE_TOP_ROOM = 96;
export const TOAST_SIDE_OFFSET = 16;
export const TOAST_GAP = 8;
// sonner's own phone breakpoint, where it switches to the phone offsets
export const TOAST_PHONE_MEDIA_QUERY = "(max-width: 600px)";
export const TOAST_SWIPE_PHONE: ("left" | "right" | "bottom")[] = ["left", "right", "bottom"];
export const TOAST_SWIPE_DESKTOP: "bottom"[] = ["bottom"];
