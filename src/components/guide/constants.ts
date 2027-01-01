import type { GuideTaskKey } from "@/lib/guide/constants";
import type { TweaksPage } from "@/components/layout/settings-constants";

export type HintTarget =
  | { kind: "add-item" }
  | { kind: "list" }
  | { kind: "new-bucket" }
  | { kind: "bucket-members" }
  | { kind: "chat" }
  | { kind: "tweaks"; page: TweaksPage }
  | { kind: "none" };

export const HINT_TARGETS: Record<GuideTaskKey, HintTarget> = {
  add_item: { kind: "add-item" },
  add_date: { kind: "add-item" },
  complete_item: { kind: "list" },
  reminder_time: { kind: "add-item" },
  repeat_item: { kind: "add-item" },
  theme: { kind: "tweaks", page: "look" },
  quiet_hours: { kind: "tweaks", page: "reminders" },
  own_bucket: { kind: "new-bucket" },
  share_bucket: { kind: "bucket-members" },
  username: { kind: "tweaks", page: "account" },
  avatar: { kind: "tweaks", page: "account" },
  capy_tone: { kind: "tweaks", page: "capy" },
  ask_capy: { kind: "chat" },
  push: { kind: "tweaks", page: "push" },
  ntfy: { kind: "tweaks", page: "ntfy" },
  telegram: { kind: "tweaks", page: "telegram" },
  smtp: { kind: "tweaks", page: "email" },
  open_tweaks: { kind: "none" },
  keyboard_shortcuts: { kind: "none" },
};

// Browsers only allow these on https (or localhost), so on a plain http server they can't be done
export const HTTPS_ONLY_TASKS: GuideTaskKey[] = ["push"];

// Shortcuts need a keyboard, so a phone or tablet with only a touchscreen doesn't get them
export const KEYBOARD_ONLY_TASKS: GuideTaskKey[] = ["keyboard_shortcuts"];
