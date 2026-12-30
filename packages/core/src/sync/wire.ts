import type { QuietHours } from "../reminders/schedule";
import type { BucketSchema, Channel, NotificationDefaults } from "../rules/schemas";

// What a pull page holds, as it travels: every date is an ISO string. A field is only sent if it is
// written out here and in the server's mapper, so a column added to a table is not sent by default

export type WireBucket = {
  id: number;
  userId: number;
  name: string;
  icon: string | null;
  color: string | null;
  notificationsRules: string;
  itemsRules: string;
  personalityRules: string;
  fieldSchema: BucketSchema | null;
  isPrivate: boolean;
  sortOrder: number;
  archivedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type WireBucketMember = {
  bucketId: number;
  userId: number;
  role: "owner" | "member";
  sortOrder: number | null;
  // Only your own: where a person's reminders go is theirs
  channels: string | null;
  username: string | null;
  avatar: string | null;
  // Missing on rows a device stored before it was sent
  timezone?: string;
};

export type WireItem = {
  id: string;
  bucketId: number;
  userId: number;
  title: string;
  description: string | null;
  deadline: string | null;
  deadlineTimezone: string | null;
  scheduledAt: string | null;
  status: string;
  properties: string | null;
  externalId: string | null;
  externalUrl: string | null;
  reminderOffsets: number[] | null;
  // Missing on rows a device stored before it was sent
  urgent?: boolean;
  notifiedAt: string | null;
  overdueNotifiedAt: string | null;
  remindNotBefore: string | null;
  sortOrder: number;
  recurring: string | null;
  source: "manual" | "ai" | "mcp" | "webhook" | "system";
  completedAt: string | null;
  completedBy: number | null;
  deletedAt: string | null;
  deletedBy: number | null;
  createdAt: string;
  updatedAt: string;
  rev: number;
  assigneeIds: number[];
};

export type WireItemReminder = {
  itemId: string;
  notifiedAt: string | null;
  overdueNotifiedAt: string | null;
  nextReminderAt: string | null;
  nextOverdueAt: string | null;
};

export type PullRecord =
  | { entity: "bucket"; id: number; rev: number; data: WireBucket }
  | { entity: "bucket_member"; id: number; rev: number; data: WireBucketMember }
  | { entity: "item"; id: string; rev: number; data: WireItem }
  | { entity: "item_reminder"; id: string; rev: number; data: WireItemReminder };

export type PullTombstone = {
  entity: "bucket" | "bucket_member" | "item" | "item_reminder";
  id: string;
  rev: number;
  bucketId: number | null;
  userId: number | null;
};

// The person's own part of when a reminder may go out. Not a row with a revision: it is small, so
// every page carries it as it is now
export type WireReminderSettings = {
  timezone: string;
  quietHours: QuietHours | null;
  // The rest is left out by older servers. Minutes before, for every bucket that has none of its own
  defaultReminders?: number[];
  // "" for the usual time
  notifyAt?: string;
  repeat?: NotificationDefaults["repeat"];
  notifyWhenOverdue?: boolean;
  medium?: NotificationDefaults["medium"];
  workingChannels?: Channel[];
};

export type PullPage = {
  reset: false;
  cursor: number;
  more: boolean;
  tombstones: PullTombstone[];
  records: PullRecord[];
  // Left out by servers from before it existed
  reminderSettings?: WireReminderSettings;
};

export type PullResult = { reset: true } | PullPage;
