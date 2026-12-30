import type { PersonalityTone } from "@heycapy/core/capy/settings";
import type { NotificationDefaults } from "@heycapy/core/rules/schemas";

type Line = { text: string; emoji: string };

// How much of the screen the panel covers, the rest shows what is under it
export const PANEL_PART = 0.86;
export const PANEL_MAX_WIDTH = 400;
// Where a swipe can start, counted from the left, and how far it goes before the panel follows:
// less would open it while scrolling. Further in, the same swipe moves an item
export const PANEL_EDGE = 40;
export const PANEL_SWIPE_DISTANCE = 12;

export const PAGES = [
  "general",
  "look",
  "bottom bar",
  "reminders",
  "capy",
  "account",
  "advanced",
  "what's new",
  "feedback",
] as const;
// Opened from the account page
export const ACCOUNT_PAGES = ["picture", "timezone", "delete account"] as const;
// Opened from the advanced page, "app" is one of the other apps
export const CHANNEL_PAGES = ["telegram", "ntfy", "email", "other apps"] as const;
export type Page =
  (typeof PAGES)[number] | (typeof ACCOUNT_PAGES)[number] | (typeof CHANNEL_PAGES)[number] | "app";

// The list the app starts on
export const START_LISTS = ["today", "last used"] as const;
export type StartList = (typeof START_LISTS)[number];
export const START_LIST_NAMES: Record<StartList, string> = {
  today: "today",
  "last used": "last list",
};
export const START_LIST_KEY = "startList";
export const LAST_LIST_KEY = "lastList";

// How long a setting has to stay the same before it is sent
export const SAVE_WAIT_MS = 700;
export const NOT_SAVED = "that wasn't saved";
export const FIRST_QUIET_HOURS = { from: "22:00", to: "07:00" } as const;
export const QUIET_HOURS_NOTE =
  "reminders wait until quiet hours are over. alarms for urgent items still ring.";
export const REPEAT_NAMES: Record<NotificationDefaults["repeat"], string> = {
  once: "no",
  daily: "every day",
};
export const ALL_DAY_AT = "all-day items ring at";
export const ALL_DAY_NOTE =
  "for items with a date but no time. urgent ones ring, the others send a reminder.";
export const USUAL_REMINDERS =
  "used for every item, unless you choose something else on the item or its bucket.";

// The server has the last word on names, this only stops the typing
export const USERNAME_MAX_LENGTH = 32;
export const TONE_NAMES: Record<PersonalityTone, string> = {
  chill: "chill",
  professional: "professional",
  motivational: "motivational",
  rude_funny: "rude & funny",
  custom: "custom",
};
// What capy says to show a tone
export const TONE_LINES: Record<Exclude<PersonalityTone, "custom">, Line> = {
  chill: { text: "rent's due at 6, no rush", emoji: "🌿" },
  professional: { text: "Your rent is due today at 6 pm.", emoji: "📌" },
  motivational: { text: "rent day! two minutes and it's done", emoji: "💪" },
  rude_funny: { text: "rent. again. it does this every month, you know", emoji: "🙄" },
};
export const CUSTOM_LINES = {
  empty: { text: "tell me how to sound", emoji: "👂" },
  saved: { text: "i'll talk the way you wrote", emoji: "👍" },
} satisfies Record<string, Line>;

export const FEEDBACK_NOTE =
  "something broke, or something you'd like? the app version and your phone's model go with it, and the reply comes to your email.";
export const FEEDBACK_SENT = "got it. thanks.";

export const NOT_SIGNED_OUT = "that device wasn't signed out";

export const PICTURE_SIZE = 32;
export const NO_TIMEZONE = "not set";
export const NO_PLACE = "no place matches";
export const DELETE_WARNING =
  "this deletes your buckets, items, history and settings for good. it can't be undone.";
export const COPY_FIRST = "want a copy first? download your data on the web.";
export const BEFORE_DELETING =
  "in each bucket's people, make someone else the owner or remove everyone. or delete the bucket.";
