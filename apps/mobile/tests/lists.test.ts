import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { NewMutation, StoredRecord } from "@heycapy/core/sync/types";
import { countItems, itemsOf, matching, openItems, todayItems } from "@/buckets/items";
import type { Snapshot } from "@/sync/snapshot";

const zoneBefore = process.env.TZ;
beforeAll(() => void (process.env.TZ = "Asia/Kolkata"));
afterAll(() => {
  if (zoneBefore === undefined) delete process.env.TZ;
  else process.env.TZ = zoneBefore;
});

const ME = 1;
// Noon in Kolkata
const NOW = new Date("2026-12-27T06:30:00.000Z");
const home = { id: 1, itemsRules: "{}" } as SyncedBucket;
const work = { id: 2, itemsRules: "{}" } as SyncedBucket;

const item = (id: string, bucketId: number, deadline: string | null, status = "active") =>
  ({
    entity: "item",
    id,
    key: `item:${id}`,
    bucketId,
    data: {
      id,
      bucketId,
      title: id,
      deadline,
      deadlineTimezone: "Asia/Kolkata",
      status,
      deletedAt: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      sortOrder: 0,
      assigneeIds: [],
    },
  }) as unknown as StoredRecord;

const records = [
  item("tonight", 1, "2026-12-27T14:30:00.000Z"),
  item("tomorrow", 1, "2026-12-28T04:30:00.000Z"),
  item("undated", 1, null),
  item("done", 1, "2026-12-27T14:00:00.000Z", "completed"),
  item("this morning", 2, "2026-12-27T03:30:00.000Z"),
  item("all day", 2, "2026-12-26T18:30:00.000Z"),
  item("last week", 2, "2026-12-20T04:30:00.000Z"),
  item("bucket gone", 3, "2026-12-27T14:30:00.000Z"),
];

const snapshot = (mutations: NewMutation[] = []) =>
  ({
    records,
    queue: mutations.map((mutation, seq) => ({ seq, sent: false, mutation })),
    readAt: NOW,
  }) as unknown as Snapshot;

const today = (mutations?: NewMutation[]) =>
  todayItems(snapshot(mutations), [home, work], ME).map(({ item, bucket }) => [item.id, bucket.id]);

describe("the today list", () => {
  it("has what is late, then what is due today, from every bucket", () => {
    expect(today()).toEqual([
      ["last week", 2],
      ["this morning", 2],
      ["all day", 2],
      ["tonight", 1],
    ]);
  });

  it("follows changes that were not sent yet", () => {
    const changed = today([
      { type: "item.patch", id: "last week", patch: { status: "completed" } },
      { type: "item.patch", id: "tomorrow", patch: { deadline: "2026-12-27T08:30:00.000Z" } },
      { type: "item.delete", id: "all day" },
    ]);
    expect(changed).toEqual([
      ["this morning", 2],
      ["tomorrow", 1],
      ["tonight", 1],
    ]);
  });
});

describe("searching", () => {
  const find = (query: string, mutations?: NewMutation[]) =>
    matching(openItems(snapshot(mutations), [home, work], ME), query).map(({ item }) => item.id);

  it("finds open items in every bucket, the soonest first and undated ones last", () => {
    expect(find("t")).toEqual(["last week", "this morning", "tonight", "tomorrow", "undated"]);
    expect(find("d")).toEqual(["all day", "undated"]);
  });

  it("minds neither capitals nor spaces around it", () => {
    expect(find("  MORN ")).toEqual(["this morning"]);
    expect(find("s m")).toEqual(["this morning"]);
  });

  it("finds nothing without a word, and takes signs as they are", () => {
    for (const query of ["", "   ", "%", "_", ".*", "nothing like it"]) {
      expect(find(query)).toEqual([]);
    }
  });

  it("follows changes that were not sent yet", () => {
    const changes: NewMutation[] = [
      { type: "item.patch", id: "tonight", patch: { title: "Dentist" } },
      { type: "item.patch", id: "tomorrow", patch: { status: "completed" } },
      { type: "item.delete", id: "this morning" },
    ];
    expect(find("dent", changes)).toEqual(["tonight"]);
    expect(find("mor", changes)).toEqual([]);
  });
});

it("counts what is open and late", () => {
  expect(countItems(itemsOf(snapshot(), home, ME), NOW)).toEqual({ open: 3, late: 0 });
  expect(countItems(itemsOf(snapshot(), work, ME), NOW)).toEqual({ open: 3, late: 2 });
});
