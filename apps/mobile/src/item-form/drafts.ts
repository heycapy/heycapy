import type { Draft } from "./draft";

// What was typed when the form was closed without adding, until the app is closed. Kept apart by
// person, as someone else may sign in on this phone
const drafts = new Map<string, Draft>();
const keyOf = (userId: number, bucketId: number) => `${userId}:${bucketId}`;

export const readDraft = (userId: number, bucketId: number) => drafts.get(keyOf(userId, bucketId));

export const keepDraft = (userId: number, bucketId: number, draft: Draft) =>
  void drafts.set(keyOf(userId, bucketId), draft);

export const dropDraft = (userId: number, bucketId: number) =>
  void drafts.delete(keyOf(userId, bucketId));
