import type { SyncStorage } from "@heycapy/core/sync/ports";
import { META_CURSOR, META_SCHEMA, META_USER_ID } from "./constants";
import { cancelUnsentDelete, enqueue, markSent, readQueue, renewDevice, settle } from "./queue";
import {
  applyPullPage,
  deviceId,
  readMeta,
  readRecords,
  resetRecords,
  wipeLocalData,
} from "./store";

export const indexedDbStorage: SyncStorage = {
  deviceId,
  owner: () => readMeta<number>(META_USER_ID),
  wipe: wipeLocalData,
  cursor: async () => (await readMeta<number>(META_CURSOR)) ?? 0,
  schema: () => readMeta<number>(META_SCHEMA),
  records: readRecords,
  applyPage: applyPullPage,
  resetRecords,
  queue: readQueue,
  enqueue,
  markSent,
  renewDevice,
  settle,
  cancelUnsentDelete,
};
