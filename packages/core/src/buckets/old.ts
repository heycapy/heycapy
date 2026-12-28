import type { StoredRecord } from "../sync/types";
import type { WireBucket } from "../sync/wire";

// What is in the trash longer than this is deleted for good
export const TRASH_RETENTION_DAYS = 30;

export type OldBucket = { id: number; name: string; kind: "archived" | "deleted"; since: Date };

// What a person can bring back, the last one put away first. A bucket is its owner's to bring back
export function listOldBuckets(records: StoredRecord[], userId: number): OldBucket[] {
  return records
    .flatMap((r) => {
      const old = r.entity === "bucket" && r.data.userId === userId && oldBucket(r.data);
      return old ? [old] : [];
    })
    .sort((a, b) => b.since.getTime() - a.since.getTime() || b.id - a.id);
}

function oldBucket({ id, name, archivedAt, deletedAt }: WireBucket): OldBucket | null {
  if (deletedAt) return { id, name, kind: "deleted", since: new Date(deletedAt) };
  return archivedAt ? { id, name, kind: "archived", since: new Date(archivedAt) } : null;
}
