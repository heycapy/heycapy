import { describe, expect, it } from "vitest";
import { listBuckets } from "@heycapy/core/buckets/list";
import type { StoredRecord } from "@heycapy/core/sync/types";
import type { WireBucket, WireBucketMember } from "@heycapy/core/sync/wire";

const ME = 1;
const OTHER = 2;

function bucket(id: number, over: Partial<WireBucket> = {}): StoredRecord {
  const data: WireBucket = {
    id,
    userId: ME,
    name: `bucket ${id}`,
    icon: null,
    color: null,
    notificationsRules: "{}",
    itemsRules: "{}",
    personalityRules: "{}",
    fieldSchema: null,
    isPrivate: false,
    sortOrder: 0,
    archivedAt: null,
    deletedAt: null,
    createdAt: `2026-01-0${id}T00:00:00.000Z`,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...over,
  };
  return { entity: "bucket", id, rev: 1, key: `bucket:${id}`, bucketId: id, data };
}

function member(bucketId: number, userId: number, sortOrder: number | null): StoredRecord {
  const data: WireBucketMember = {
    bucketId,
    userId,
    role: "owner",
    sortOrder,
    channels: null,
    username: null,
    avatar: null,
  };
  const id = bucketId * 10 + userId;
  return { entity: "bucket_member", id, rev: 1, key: `bucket_member:${id}`, bucketId, data };
}

const ids = (records: StoredRecord[]) => listBuckets(records, ME).map((b) => b.id);

describe("listBuckets", () => {
  it("leaves out deleted and archived buckets", () => {
    const at = "2026-02-01T00:00:00.000Z";
    expect(ids([bucket(1), bucket(2, { deletedAt: at }), bucket(3, { archivedAt: at })])).toEqual([
      1,
    ]);
  });

  it("follows the person's own order, not another member's, with the rest last", () => {
    expect(
      ids([
        bucket(1),
        bucket(2),
        bucket(3),
        member(1, ME, null),
        member(2, ME, 1),
        member(3, ME, 0),
        member(1, OTHER, 0),
      ])
    ).toEqual([3, 2, 1]);
  });

  it("orders buckets nobody arranged by their own order, then age", () => {
    expect(ids([bucket(3), bucket(2), bucket(1, { sortOrder: 5 })])).toEqual([2, 3, 1]);
  });

  it("keeps a bucket's colour when the person arranges them differently", () => {
    const colours = (records: StoredRecord[]) =>
      Object.fromEntries(listBuckets(records, ME).map((b) => [b.id, b.colorIndex]));
    const all = [bucket(1), bucket(2)];
    expect(colours([...all, member(2, ME, 0), member(1, ME, 1)])).toEqual(colours(all));
  });
});
