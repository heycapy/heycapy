import type { BucketSchema } from "../rules/schemas";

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

export type PullPage = {
  reset: false;
  cursor: number;
  more: boolean;
  tombstones: PullTombstone[];
  records: PullRecord[];
};

export type PullResult = { reset: true } | PullPage;
