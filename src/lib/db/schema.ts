import { newItemId } from "@/lib/items/item-id";
import {
  CONTROL_SIZE,
  CONTROL_SIZES,
  LOOK,
  LOOKS,
  DEFAULT_TICK_SOUND,
  HAND,
  HANDS,
  BUCKET_SORT,
  BUCKET_SORTS,
  BAR_ADD,
  BAR_ADDS,
  BAR_BUCKET,
  BAR_BUCKETS,
  LIST_BACKGROUND,
  LIST_BACKGROUNDS,
  LIST_COVER,
  LIST_COVERS,
  TEXT_SIZE,
  TEXT_SIZES,
  TICK_SOUNDS,
} from "@/constants";
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
  type AnySQLiteColumn,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { PERSONALITY_TONES } from "@heycapy/core/capy/settings";
import type { BucketSchema } from "@heycapy/core/rules/schemas";
import type { StoredKeybinds } from "@/lib/keybinds/schema";
import { ITEM_STATUS } from "@heycapy/core/items/constants";

// users

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  username: text("username").unique(),
  // 256 palette codes, one per cell (core's people/avatar.ts), null until the person draws one
  avatar: text("avatar"),
  usernameBonusChanges: integer("username_bonus_changes").notNull().default(0),
  // The newest "what's new" release this person has opened, a dot shows until it's the latest.
  // Sign-up starts on the latest, accounts from before 0.4.0 were set to 0.3.0 so they see it
  lastSeenRelease: text("last_seen_release"),
  // Bumped by "sign out everywhere", sessions issued under an older version stop working
  sessionVersion: integer("session_version").notNull().default(1),
  // No longer used: the guide had a button in the header that could be hidden
  guideHidden: integer("guide_hidden", { mode: "boolean" }).notNull().default(false),
  // Accounts made before the guide opened by itself count as seen; signup sets it to false
  guideSeen: integer("guide_seen", { mode: "boolean" }).notNull().default(true),
  // Every account from before the look picker gets it once too
  lookPicked: integer("look_picked", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const usernameChanges = sqliteTable(
  "username_changes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    oldUsername: text("old_username"),
    newUsername: text("new_username").notNull(),
    byAdmin: integer("by_admin", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("idx_username_changes_user_id").on(t.userId, t.createdAt),
    index("idx_username_changes_old_username").on(t.oldUsername, t.createdAt),
  ]
);

// user_settings

export const userSettings = sqliteTable("user_settings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  theme: text("theme", {
    enum: [
      "capy",
      "light",
      "dark",
      "gruvbox",
      "gruvbox-light",
      "gruvbox-dark-2",
      "terminal",
      "everforest-dark",
      "tokyonight",
      "rosepine",
      "rosepine-dark",
      "nord",
      "dracula",
      "solarized-dark",
      "catppuccin-mocha",
      "one-dark",
      "nightowl",
      "midnight",
    ],
  })
    .notNull()
    .default("capy"),
  look: text("look", { enum: LOOKS }).notNull().default(LOOK.original),
  controlSize: text("control_size", { enum: CONTROL_SIZES }).notNull().default(CONTROL_SIZE.medium),
  tickSound: text("tick_sound", { enum: TICK_SOUNDS }).notNull().default(DEFAULT_TICK_SOUND),
  reduceMotion: integer("reduce_motion", { mode: "boolean" }).notNull().default(false),
  textSize: text("text_size", { enum: TEXT_SIZES }).notNull().default(TEXT_SIZE.default),
  listCover: text("list_cover", { enum: LIST_COVERS }).notNull().default(LIST_COVER.clear),
  listBackground: text("list_background", { enum: LIST_BACKGROUNDS })
    .notNull()
    .default(LIST_BACKGROUND.none),
  barBucket: text("bar_bucket", { enum: BAR_BUCKETS }).notNull().default(BAR_BUCKET.name),
  barAdd: text("bar_add", { enum: BAR_ADDS }).notNull().default(BAR_ADD.wide),
  barSearch: integer("bar_search", { mode: "boolean" }).notNull().default(false),
  barCapy: integer("bar_capy", { mode: "boolean" }).notNull().default(true),
  hand: text("hand", { enum: HANDS }).notNull().default(HAND.right),
  lastBucketId: integer("last_bucket_id"),
  bucketSort: text("bucket_sort", { enum: BUCKET_SORTS }).notNull().default(BUCKET_SORT.custom),
  keybinds: text("keybinds", { mode: "json" }).$type<StoredKeybinds>().notNull().default({}),
  timezone: text("timezone").notNull().default("UTC"),
  personalityTone: text("personality_tone", { enum: PERSONALITY_TONES }).notNull().default("chill"),
  personalityEmoji: integer("personality_emoji", { mode: "boolean" }).notNull().default(true),
  personalityCustomPrompt: text("personality_custom_prompt"),
  aiProvider: text("ai_provider", { enum: ["ollama", "openai", "anthropic", "groq", "gemini"] }),
  aiApiKey: text("ai_api_key"),
  aiModel: text("ai_model"),
  // every provider's key (encrypted) and model the user typed, so switching providers in
  // tweaks brings them back, ai_api_key / ai_model above stay the ones capy actually uses
  aiSavedKeys: text("ai_saved_keys"),
  aiOllamaUrl: text("ai_ollama_url"),
  aiCompactThreshold: integer("ai_compact_threshold").notNull().default(40),
  aiNotifyMessages: integer("ai_notify_messages", { mode: "boolean" }).notNull().default(true),
  // hosted only and when off capy answers on heycapy ai while a saved key stays
  aiUseOwnKey: integer("ai_use_own_key", { mode: "boolean" }).notNull().default(true),
  // result of the last call on the users own key or ollama server
  aiKeyStatus: text("ai_key_status", { enum: ["working", "failed"] }),
  aiKeyError: text("ai_key_error"),
  aiKeyCheckedAt: integer("ai_key_checked_at", { mode: "timestamp" }),
  notificationsEmail: integer("notifications_email", { mode: "boolean" }).notNull().default(true),
  notificationEmailTo: text("notification_email_to"),
  notificationsPush: integer("notifications_push", { mode: "boolean" }).notNull().default(true),
  ntfyUrl: text("ntfy_url"),
  ntfyTopic: text("ntfy_topic"),
  telegramChatId: text("telegram_chat_id"),
  telegramLinkCodeHash: text("telegram_link_code_hash"),
  telegramLinkExpiresAt: integer("telegram_link_expires_at", { mode: "timestamp" }),
  notificationsTelegram: integer("notifications_telegram", { mode: "boolean" })
    .notNull()
    .default(false),
  transcriptionProvider: text("transcription_provider"),
  transcriptionApiKey: text("transcription_api_key"),
  transcriptionModel: text("transcription_model"),
  telegramState: text("telegram_state"),
  emailProvider: text("email_provider"),
  smtpHost: text("smtp_host"),
  smtpPort: integer("smtp_port"),
  smtpUser: text("smtp_user"),
  smtpPass: text("smtp_pass"),
  smtpFrom: text("smtp_from"),
  // "HH:MM" in the user's timezone, nothing is sent in between, whatever the bucket
  quietHoursFrom: text("quiet_hours_from"),
  quietHoursTo: text("quiet_hours_to"),
  // NotificationDefaults as JSON, null = the built-in values
  notificationDefaults: text("notification_defaults"),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// auth_rate_limits

export const authRateLimits = sqliteTable("auth_rate_limits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  otpSendCount: integer("otp_send_count").notNull().default(0),
  otpSendWindowStart: integer("otp_send_window_start", { mode: "timestamp" }),
  verifyFailCount: integer("verify_fail_count").notNull().default(0),
  lockedUntil: integer("locked_until", { mode: "timestamp" }),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// otps

export const otps = sqliteTable("otps", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  code: text("code").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  usedAt: integer("used_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// api_tokens — one per signed in native device. Only the hash is kept, revoking deletes the row

export const apiTokens = sqliteTable(
  "api_tokens",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    deviceName: text("device_name").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    lastUsedAt: integer("last_used_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("idx_api_tokens_user_id").on(t.userId)]
);

// buckets

export const buckets = sqliteTable(
  "buckets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    icon: text("icon"),
    color: text("color"),
    notificationsRules: text("notifications_rules").notNull().default("{}"),
    itemsRules: text("items_rules").notNull().default("{}"),
    mcpRules: text("mcp_rules"),
    personalityRules: text("personality_rules").notNull().default("{}"),
    fieldSchema: text("field_schema").$type<BucketSchema>(),
    telegramConfig: text("telegram_config"),
    webhookKey: text("webhook_key"),
    mcpIntegration: text("mcp_integration"),
    mcpConfig: text("mcp_config"),
    lastSyncedAt: integer("last_synced_at", { mode: "timestamp" }),
    isPrivate: integer("is_private", { mode: "boolean" }).notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    archivedAt: integer("archived_at", { mode: "timestamp" }),
    deletedAt: integer("deleted_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    // Stamped by triggers (migration 0057) from sync_state, whatever writes the row
    rev: integer("rev").notNull().default(0),
  },
  (t) => [index("idx_buckets_rev").on(t.rev)]
);

// bucket_members — who can use a bucket. The owner has a row too: a trigger (migration 0029) adds it
// when a bucket is created, so no insert site can forget it. buckets.user_id stays the owner.

export const bucketMembers = sqliteTable(
  "bucket_members",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    bucketId: integer("bucket_id")
      .notNull()
      .references(() => buckets.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["owner", "member"] })
      .notNull()
      .default("member"),
    // Where this person's reminders for the bucket go, see MemberChannels
    channels: text("channels").notNull().default('{"medium":[],"webhooks":[]}'),
    sortOrder: integer("sort_order"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    // Stamped by triggers (migration 0057) from sync_state, whatever writes the row
    rev: integer("rev").notNull().default(0),
  },
  (t) => [
    uniqueIndex("idx_bucket_members_bucket_user").on(t.bucketId, t.userId),
    index("idx_bucket_members_user_id").on(t.userId),
    index("idx_bucket_members_rev").on(t.rev),
  ]
);

// bucket_invites — a code the owner hands out to let one person join, only its hash is stored, so a
// code can be shown once and never again

export const bucketInvites = sqliteTable(
  "bucket_invites",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    bucketId: integer("bucket_id")
      .notNull()
      .references(() => buckets.id, { onDelete: "cascade" }),
    createdBy: integer("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    codeHash: text("code_hash").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    usedAt: integer("used_at", { mode: "timestamp" }),
    usedBy: integer("used_by").references(() => users.id, { onDelete: "set null" }),
    revokedAt: integer("revoked_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex("idx_bucket_invites_code_hash").on(t.codeHash),
    index("idx_bucket_invites_bucket_id").on(t.bucketId),
  ]
);

// invite_attempts — wrong codes per signed in user, so a code can't be guessed by trying many

export const inviteAttempts = sqliteTable("invite_attempts", {
  userId: integer("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  failCount: integer("fail_count").notNull().default(0),
  lockedUntil: integer("locked_until", { mode: "timestamp" }),
});

// items

export const items = sqliteTable(
  "items",
  {
    id: text("id").primaryKey().$defaultFn(newItemId),
    bucketId: integer("bucket_id")
      .notNull()
      .references(() => buckets.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    deadline: integer("deadline", { mode: "timestamp" }),
    // The clock the deadline was set on, an all-day item is midnight here, so its date is the same for everyone
    deadlineTimezone: text("deadline_timezone"),
    scheduledAt: integer("scheduled_at", { mode: "timestamp" }),
    status: text("status").notNull().default(ITEM_STATUS.active),
    properties: text("properties"),
    externalId: text("external_id"),
    externalUrl: text("external_url"),
    // Minutes before the deadline, largest first, null follows the bucket's default
    reminderOffsets: text("reminder_offsets", { mode: "json" }).$type<number[]>(),
    // Rings an alarm on the phone at the deadline
    urgent: integer("urgent", { mode: "boolean" }).notNull().default(false),
    // Set for everyone: a trigger (migration 0034) copies each write to every item_reminders row
    notifiedAt: integer("notified_at", { mode: "timestamp" }),
    overdueNotifiedAt: integer("overdue_notified_at", { mode: "timestamp" }),
    remindNotBefore: integer("remind_not_before", { mode: "timestamp" }),
    sortOrder: integer("sort_order").notNull().default(0),
    recurring: text("recurring"),
    source: text("source", { enum: ["manual", "ai", "mcp", "webhook", "system"] })
      .notNull()
      .default("manual"),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    completedBy: integer("completed_by").references(() => users.id, { onDelete: "set null" }),
    deletedAt: integer("deleted_at", { mode: "timestamp" }),
    // Who moved it to the trash, so a shared trash can say, null when it isn't known
    deletedBy: integer("deleted_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    // Stamped by triggers (migration 0057) from sync_state, whatever writes the row
    rev: integer("rev").notNull().default(0),
  },
  (t) => [index("idx_items_rev").on(t.rev)]
);

// item_assignees — the members who should do an item and are reminded about it, none means a plain
// reminder nobody is pinged about

export const itemAssignees = sqliteTable(
  "item_assignees",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [
    uniqueIndex("idx_item_assignees_item_user").on(t.itemId, t.userId),
    index("idx_item_assignees_user_id").on(t.userId),
  ]
);

// item_reminders — one reminder schedule per item and person reminded: its assignees

export const itemReminders = sqliteTable(
  "item_reminders",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    notifiedAt: integer("notified_at", { mode: "timestamp" }),
    overdueNotifiedAt: integer("overdue_notified_at", { mode: "timestamp" }),
    nextReminderAt: integer("next_reminder_at", { mode: "timestamp" }),
    nextOverdueAt: integer("next_overdue_at", { mode: "timestamp" }),
    // Stamped by triggers (migration 0057) from sync_state, whatever writes the row
    rev: integer("rev").notNull().default(0),
  },
  (t) => [
    uniqueIndex("idx_item_reminders_item_user").on(t.itemId, t.userId),
    index("idx_item_reminders_rev").on(t.rev),
    index("idx_item_reminders_user_id").on(t.userId),
    index("idx_item_reminders_next_reminder_at").on(t.nextReminderAt),
    index("idx_item_reminders_next_overdue_at").on(t.nextOverdueAt),
  ]
);

// sync_state — the one row holding the revision counter every synced write takes its number from.
// A device with a cursor below min_rev missed tombstones that were pruned and downloads everything again
export const syncState = sqliteTable(
  "sync_state",
  {
    id: integer("id").primaryKey(),
    rev: integer("rev").notNull().default(0),
    minRev: integer("min_rev").notNull().default(0),
  },
  (t) => [check("sync_state_one_row", sql`${t.id} = 1`)]
);

// sync_tombstones — a delete as a row in the change feed, written by triggers so a cascade or a
// purge is covered too. entity_id is the key a device holds the row under (a bucket's or a
// membership's id, an item's id, for a reminder the item it belongs to); bucket_id and user_id say
// who may be told. Rows with rev <= sync_state.min_rev have been pruned
export const syncTombstones = sqliteTable("sync_tombstones", {
  rev: integer("rev").primaryKey(),
  entity: text("entity", { enum: ["bucket", "bucket_member", "item", "item_reminder"] }).notNull(),
  entityId: text("entity_id").notNull(),
  bucketId: integer("bucket_id"),
  userId: integer("user_id"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// sync_devices — the last change number applied from each device, so a push that is sent twice
// changes nothing the second time. One row per device, written in the same transaction as the change
export const syncDevices = sqliteTable(
  "sync_devices",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    deviceId: text("device_id").notNull(),
    lastSeq: integer("last_seq").notNull().default(0),
  },
  (t) => [uniqueIndex("idx_sync_devices_user_device").on(t.userId, t.deviceId)]
);

// notification_queue — reliable delivery with retries

export const notificationQueue = sqliteTable("notification_queue", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  itemId: text("item_id").references(() => items.id, { onDelete: "set null" }),
  medium: text("medium", { enum: ["email", "ntfy", "telegram", "push", "webhook"] }).notNull(),
  webhookId: integer("webhook_id").references(() => outgoingWebhooks.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  message: text("message").notNull(),
  status: text("status", {
    enum: ["pending", "sending", "sent", "failed", "dead", "cancelled", "skipped"],
  })
    .notNull()
    .default("pending"),
  kind: text("kind", { enum: ["reminder", "overdue", "arrival"] }),
  skipReason: text("skip_reason", { enum: ["notSelected", "notSetUp"] }),
  attempts: integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(3),
  nextRetryAt: integer("next_retry_at", { mode: "timestamp" }),
  lastError: text("last_error"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  sentAt: integer("sent_at", { mode: "timestamp" }),
  dismissedAt: integer("dismissed_at", { mode: "timestamp" }),
  telegramMessageId: integer("telegram_message_id"),
});

// notification_log — immutable audit trail

export const notificationLog = sqliteTable("notification_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  itemId: text("item_id").references(() => items.id, { onDelete: "set null" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  medium: text("medium", { enum: ["email", "ntfy", "telegram", "push", "webhook"] }).notNull(),
  webhookId: integer("webhook_id").references(() => outgoingWebhooks.id, { onDelete: "set null" }),
  message: text("message").notNull(),
  status: text("status", { enum: ["sent", "failed"] })
    .notNull()
    .default("sent"),
  error: text("error"),
  sentAt: integer("sent_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// chat_sessions

export const chatSessions = sqliteTable("chat_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  source: text("source", { enum: ["web", "telegram"] })
    .notNull()
    .default("web"),
  summary: text("summary"),
  // Id of the last message the summary covers, every later message is given to the model as is
  summaryThrough: integer("summary_through"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// chat_messages

export const chatMessages = sqliteTable("chat_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id")
    .notNull()
    .references(() => chatSessions.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["user", "assistant"] }).notNull(),
  content: text("content").notNull(),
  // what capy's tools changed for this reply, one line each, so the next message knows
  toolLog: text("tool_log"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// templates — builtin (seeded) + user-created
// rulesJson: existing rulebook (notifications/items/personality)
// fieldSchemaJson: BucketSchema JSON (fields, statuses, notificationTriggers)

export const templates = sqliteTable("templates", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  rulesJson: text("rules_json").notNull(),
  fieldSchemaJson: text("field_schema_json"),
  isBuiltin: integer("is_builtin", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Server-side problems for the admin view, kept for a couple of weeks
export const systemErrors = sqliteTable(
  "system_errors",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    level: text("level", { enum: ["critical", "error", "warning"] })
      .notNull()
      .default("error"),
    source: text("source").notNull(),
    message: text("message").notNull(),
    // JSON: stack trace, what was being worked on, and where the app ran
    details: text("details"),
    // Set once an admin has been told, so the hourly digest never repeats it
    alertedAt: integer("alerted_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("idx_system_errors_created_at").on(t.createdAt)]
);

export const pushSubscriptions = sqliteTable(
  "push_subscriptions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    deviceName: text("device_name").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("idx_push_subscriptions_user_id").on(t.userId)]
);

// outgoing webhooks a user sets up once in tweaks, buckets pick them by name
export const outgoingWebhooks = sqliteTable(
  "outgoing_webhooks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    url: text("url").notNull(),
    secret: text("secret").notNull(),
    isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("idx_outgoing_webhooks_user_id").on(t.userId)]
);

// Server-wide values generated on first use, e.g. the web push (VAPID) keys
export const serverSecrets = sqliteTable("server_secrets", {
  name: text("name").primaryKey(),
  value: text("value").notNull(),
});

export const itemActions = sqliteTable(
  "item_actions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    action: text("action", { enum: ["done", "remindAgain", "cancelRemindAgain"] }).notNull(),
    source: text("source", { enum: ["app", "telegram", "email", "ntfy", "push"] }).notNull(),
    remindAt: integer("remind_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("idx_item_actions_item_id").on(t.itemId)]
);

// One row per capy answer or chat summary: what it cost in tokens and who paid for the model
export const aiUsage = sqliteTable(
  "ai_usage",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sessionId: integer("session_id").references(() => chatSessions.id, { onDelete: "set null" }),
    source: text("source", { enum: ["web", "telegram", "summary", "voice"] }).notNull(),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    key: text("key", { enum: ["own", "server"] }).notNull(),
    calls: integer("calls").notNull(),
    inputTokens: integer("input_tokens").notNull(),
    outputTokens: integer("output_tokens").notNull(),
    // parts of input tokens since providers bill cache reads and writes at their own rates
    cacheReadTokens: integer("cache_read_tokens").notNull().default(0),
    cacheWriteTokens: integer("cache_write_tokens").notNull().default(0),
    // Calls whose provider didn't say how many tokens they used
    unreportedCalls: integer("unreported_calls").notNull().default(0),
    // millionths of a dollar at the price when it ran and null on the user's own key or an unknown price
    costMicros: integer("cost_micros"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("idx_ai_usage_user_id_created_at").on(t.userId, t.createdAt)]
);

// append only so the balance is the sum of amounts and rows never change

export const creditLedger = sqliteTable(
  "credit_ledger",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    kind: text("kind", {
      enum: ["grant", "purchase", "message", "refund", "reversal", "admin", "reward"],
    }).notNull(),
    // unique so a message is refunded at most once
    refundOf: integer("refund_of").references((): AnySQLiteColumn => creditLedger.id),
    note: text("note"),
    // the admin who made an admin row
    actor: text("actor"),
    // the payment provider and its id for the payment or refund, so a retried webhook never credits twice
    provider: text("provider"),
    providerRef: text("provider_ref"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("idx_credit_ledger_user_id").on(t.userId),
    uniqueIndex("idx_credit_ledger_refund_of").on(t.refundOf),
    uniqueIndex("idx_credit_ledger_provider_ref").on(t.provider, t.providerRef, t.kind),
  ]
);

// guide_tasks — a getting started task the person has done, kept once so its reward is paid once

export const guideTasks = sqliteTable(
  "guide_tasks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    task: text("task").notNull(),
    doneAt: integer("done_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("idx_guide_tasks_user_task").on(t.userId, t.task)]
);

// a checkout we started, so a payment finds its user from the session id and not from anything the buyer sent
export const checkoutSessions = sqliteTable(
  "checkout_sessions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    sessionId: text("session_id").notNull(),
    pack: text("pack").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex("idx_checkout_sessions_session").on(t.provider, t.sessionId),
    index("idx_checkout_sessions_user_id").on(t.userId),
  ]
);
