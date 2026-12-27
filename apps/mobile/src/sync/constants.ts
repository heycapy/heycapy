import type { SyncStatus } from "./runner";

export const SYNC_DB = "heycapy-sync.db";

export const META = {
  cursor: "cursor",
  deviceId: "deviceId",
  reminderSettings: "reminderSettings",
  schema: "schema",
  userId: "userId",
} as const;

// One entry per version, run in order. Only ever add to the end: the queue holds what the person
// typed and is never dropped
export const MIGRATIONS = [
  `CREATE TABLE records (key TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL);
   CREATE TABLE meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
   CREATE TABLE queue (
     seq INTEGER PRIMARY KEY AUTOINCREMENT,
     sent INTEGER NOT NULL DEFAULT 0,
     mutation TEXT NOT NULL
   );
   CREATE TABLE rejections (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     mutation TEXT NOT NULL,
     reason TEXT NOT NULL,
     title TEXT,
     notified INTEGER NOT NULL DEFAULT 0
   );`,
];

export const SYNC_CALL_TIMEOUT_MS = 30_000;
// While the app is open: how often it asks for what changed elsewhere, and how long it waits after
// a round that failed, doubling up to the same time
export const SYNC_EVERY_MS = 30_000;
export const SYNC_RETRY_MS = 2_000;

export const SYNC_NOTICES: Partial<Record<SyncStatus, string>> = {
  retry: "can't reach heycapy · showing what's saved on this phone",
  upgrade: "update the app to keep syncing · showing what's saved on this phone",
  failed: "this phone can't read or save its copy of your buckets",
};

export const waitingNotice = (count: number) =>
  `can't reach heycapy · ${count === 1 ? "1 change" : `${count} changes`} waiting to be sent`;

export const UNSENT_WARNING = {
  title: "Sign out and lose changes?",
  message: (count: number) =>
    `${count === 1 ? "1 change hasn't" : `${count} changes haven't`} been sent yet. Signing out deletes ${count === 1 ? "it" : "them"} from this phone.`,
};
