import { expect, it } from "vitest";
import { listOldBuckets } from "@heycapy/core/buckets/old";
import type { StoredRecord } from "@heycapy/core/sync/types";

const ME = 1;
const bucket = (id: number, dates: { archivedAt?: string; deletedAt?: string }, userId = ME) =>
  ({
    entity: "bucket",
    id,
    data: { id, userId, name: `bucket ${id}`, archivedAt: null, deletedAt: null, ...dates },
  }) as unknown as StoredRecord;

it("lists a person's own archived and deleted buckets, the last one put away first", () => {
  const day = (n: number) => `2026-12-0${n}T10:00:00.000Z`;
  const records = [
    bucket(1, {}),
    bucket(2, { archivedAt: day(1) }),
    bucket(3, { deletedAt: day(3) }),
    bucket(4, { archivedAt: day(4), deletedAt: day(2) }),
    bucket(5, { archivedAt: day(5) }, 2),
    { entity: "item", id: "a", data: { deletedAt: day(5) } } as unknown as StoredRecord,
  ];
  expect(listOldBuckets(records, ME)).toEqual([
    { id: 3, name: "bucket 3", kind: "deleted", since: new Date(day(3)) },
    { id: 4, name: "bucket 4", kind: "deleted", since: new Date(day(2)) },
    { id: 2, name: "bucket 2", kind: "archived", since: new Date(day(1)) },
  ]);
});
