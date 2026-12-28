import type { SyncedItem } from "@heycapy/core/items/list";
import type { StoredRecord } from "@heycapy/core/sync/types";
import { NAMELESS } from "@/item-form/constants";

export type Other = { userId: number; name: string; avatar: string | null };
type Members = Map<number, Other[]>;

export function membersByBucket(records: StoredRecord[]): Members {
  const members: Members = new Map();
  for (const r of records) {
    if (r.entity !== "bucket_member") continue;
    const { bucketId, userId, username, avatar } = r.data;
    const member = { userId, name: username ?? NAMELESS, avatar };
    members.set(bucketId, [...(members.get(bucketId) ?? []), member]);
  }
  return members;
}

// Who a shared bucket's item is for instead of this person, empty for no one. null leaves it
// unmarked: it is theirs, maybe with others
export function othersFor(
  { bucketId, assigneeIds }: Pick<SyncedItem, "bucketId" | "assigneeIds">,
  members: Members,
  me: number
): Other[] | null {
  const inBucket = members.get(bucketId) ?? [];
  if (inBucket.length < 2 || assigneeIds.includes(me)) return null;
  return inBucket
    .filter(({ userId }) => assigneeIds.includes(userId))
    .sort((a, b) => a.name.localeCompare(b.name) || a.userId - b.userId);
}
