import type { NewMutation, NewRejection, QueueEntry, StoredRecord } from "./types";
import type { PullPage } from "./wire";

// What the engine asks of the device's database. A web app backs it with IndexedDB, a phone with
// SQLite; tests/contract/sync-storage.ts holds what every backing must do
export type SyncStorage = {
  // The id this device pushes under: made and saved on first ask
  deviceId(): Promise<string>;
  // Who the cache and queue belong to, undefined before the first page
  owner(): Promise<number | undefined>;
  // Another person signed in: records, cursor and queue all go
  wipe(): Promise<void>;
  cursor(): Promise<number>;
  schema(): Promise<number | undefined>;
  records(): Promise<StoredRecord[]>;
  // The rows the page changes, the new cursor and the queue entries it `settles` commit together, or
  // not at all: a change never leaves the queue before its row is here
  applyPage(page: PullPage, userId: number, schema: number, settles?: number[]): Promise<void>;
  // A download from cursor 0: the cache goes, the queue stays
  resetRecords(schema?: number): Promise<void>;
  queue(): Promise<QueueEntry[]>;
  // Gives the entry a seq that was never used before, folding it into unsent ones where it can
  enqueue(mutation: NewMutation): Promise<void>;
  // Resolves with the ones that had never been sent before
  markSent(seqs: number[]): Promise<number[]>;
  // Gives this device a new id if any of these is still queued, so the server takes them. They
  // stay marked as sent
  renewDevice(seqs: number[]): Promise<void>;
  // Entries leave the queue and the refusals are kept, in one commit
  settle(seqs: number[], rejections: NewRejection[]): Promise<void>;
  // True if the delete had not left the device and is now gone from the queue
  cancelUnsentDelete(itemId: string): Promise<boolean>;
};

// Only what the engine reads of an answer: a redirect to the login page counts as 401, and a call
// that times out throws
export type TransportResponse = { status: number; json(): Promise<unknown> };

export type TransportInit = { method?: string; headers?: Record<string, string>; body?: string };

export type Transport = (path: string, init?: TransportInit) => Promise<TransportResponse>;
