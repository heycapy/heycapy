import type { Draft } from "./draft";

// The bucket's id, or the today list
export type AddedFrom = number | "today";
type Kept = { bucketId: number; draft: Draft };

// What was typed when the drawer was closed without adding, until the app is closed. Kept apart by
// person, as someone else may sign in on this phone
const drafts = new Map<string, Kept>();
const keyOf = (userId: number, from: AddedFrom) => `${userId}:${from}`;

export const readDraft = (userId: number, from: AddedFrom) => drafts.get(keyOf(userId, from));

export const keepDraft = (userId: number, from: AddedFrom, kept: Kept) =>
  void drafts.set(keyOf(userId, from), kept);

export const dropDraft = (userId: number, from: AddedFrom) =>
  void drafts.delete(keyOf(userId, from));
