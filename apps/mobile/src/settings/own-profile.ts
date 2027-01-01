import type { StoredRecord } from "@heycapy/core/sync/types";

export type OwnProfile = { name: string | null; avatar: string | null };

// Someone is a member of their own buckets too, so their name and picture are here while offline
export function ownProfile(records: readonly StoredRecord[], me: number): OwnProfile {
  for (const record of records) {
    if (record.entity !== "bucket_member" || record.data.userId !== me) continue;
    return { name: record.data.username, avatar: record.data.avatar };
  }
  return { name: null, avatar: null };
}
