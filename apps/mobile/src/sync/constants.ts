export const SYNC_DB = "heycapy-sync.db";

export const META = {
  cursor: "cursor",
  deviceId: "deviceId",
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
