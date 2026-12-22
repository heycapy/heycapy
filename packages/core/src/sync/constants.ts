export const PUSH_MAX_MUTATIONS = 100;
export const PUSH_MAX_BYTES = 1_000_000;
export const PULL_DEFAULT_LIMIT = 500;
export const PULL_MAX_LIMIT = 1000;
export const SYNC_PROTOCOL_VERSION = 1;
export const SYNC_MIN_PROTOCOL_VERSION = 1;
export const SYNC_SCHEMA_VERSION = 1;
export const SYNC_PROTOCOL_HEADER = "x-sync-protocol";
// A newer server may send kinds this version has never heard of: they are skipped and the cursor
// still moves on, so adding a kind is not a protocol change
export const SYNC_ENTITIES: readonly string[] = [
  "bucket",
  "bucket_member",
  "item",
  "item_reminder",
];
