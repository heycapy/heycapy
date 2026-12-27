import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { PullPage, PullRecord } from "@heycapy/core/sync/wire";
import { readSnapshot } from "@/sync/snapshot";
import { sqliteStorage } from "@/sync/storage";
import { testDatabase } from "./sqlite";

const ME = 9;
const page: PullPage = {
  reset: false,
  cursor: 4,
  more: false,
  tombstones: [],
  records: [
    {
      entity: "bucket",
      id: 1,
      rev: 1,
      data: { id: 1, name: "home" } as Extract<PullRecord, { entity: "bucket" }>["data"],
    },
  ],
};
const open = () => sqliteStorage({ open: async () => testDatabase(), newId: randomUUID });

describe("what the screens are shown", () => {
  it("is what was downloaded", async () => {
    const storage = open();
    expect((await readSnapshot(storage, ME)).downloaded).toBe(false);
    await storage.applyPage(page, ME, 1);
    expect(await readSnapshot(storage, ME)).toMatchObject({
      downloaded: true,
      records: [{ key: "bucket:1" }],
    });
  });

  it("is never another person's data", async () => {
    const storage = open();
    await storage.applyPage(page, ME, 1);
    await storage.enqueue({ type: "item.delete", id: "a" });
    expect(await readSnapshot(storage, ME + 1)).toMatchObject({
      downloaded: false,
      records: [],
      queue: [],
    });
  });
});
