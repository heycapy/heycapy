import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { NewMutation } from "@heycapy/core/sync/types";
import type { PullPage } from "@heycapy/core/sync/wire";
import { MIGRATIONS } from "@/sync/constants";
import type { Database } from "@/sync/database";
import { sqliteStorage } from "@/sync/storage";
import { describeSyncStorage } from "../../../tests/contract/sync-storage";
import { testDatabase } from "./sqlite";

const storageOn = (db: Database) => sqliteStorage({ open: async () => db, newId: randomUUID });
const create = (id: string): NewMutation => ({
  type: "item.create",
  id,
  bucketId: 1,
  title: `it's "${id}" 🦫`,
  deadline: null,
});
const page = (cursor: number): PullPage => ({
  reset: false,
  cursor,
  more: false,
  tombstones: [],
  records: [
    {
      entity: "bucket",
      id: 1,
      rev: 1,
      data: { id: 1, name: `it's "home" 🦫` } as Extract<
        PullPage["records"][number],
        { entity: "bucket" }
      >["data"],
    },
  ],
});

describeSyncStorage("SQLite", () => storageOn(testDatabase()));

describe("the phone's database", () => {
  let folder: string;
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "heycapy-mobile-"));
  });
  afterEach(() => rmSync(folder, { recursive: true }));

  it("still has everything after the app is closed and opened", async () => {
    const file = join(folder, "sync.db");
    const before = storageOn(testDatabase(file));
    const id = await before.deviceId();
    await before.applyPage(page(4), 9, 1);
    await before.enqueue(create("a"));

    const after = storageOn(testDatabase(file));
    expect(await after.deviceId()).toBe(id);
    expect(await after.cursor()).toBe(4);
    expect(await after.records()).toEqual(await before.records());
    expect(await after.records()).toMatchObject([
      { key: "bucket:1", data: { name: `it's "home" 🦫` } },
    ]);
    expect((await after.queue()).map((e) => e.mutation)).toEqual([create("a")]);
  });

  it("keeps changes made at the same moment, in order", async () => {
    const storage = storageOn(testDatabase());
    const ids = Array.from({ length: 20 }, (_, i) => `item-${i}`);
    await Promise.all([
      ...ids.map((id) => storage.enqueue(create(id))),
      storage.applyPage(page(4), 9, 1),
    ]);
    expect((await storage.queue()).map((e) => e.mutation.id)).toEqual(ids);
    expect(await storage.cursor()).toBe(4);
  });

  it("makes one device id when two ask at once", async () => {
    const storage = storageOn(testDatabase());
    const [one, two] = await Promise.all([storage.deviceId(), storage.deviceId()]);
    expect(one).toBe(two);
  });

  it("saves neither the rows nor the cursor when a page fails halfway, and carries on", async () => {
    const db = testDatabase();
    let failing = false;
    const storage = storageOn({
      ...db,
      runAsync: (sql, params) =>
        failing && sql.includes("INTO meta")
          ? Promise.reject(new Error("disk full"))
          : db.runAsync(sql, params),
    });
    await storage.applyPage({ ...page(2), records: [] }, 9, 1);

    failing = true;
    await expect(storage.applyPage(page(4), 9, 1)).rejects.toThrow("disk full");
    failing = false;
    expect(await storage.records()).toEqual([]);
    expect(await storage.cursor()).toBe(2);

    await storage.applyPage(page(4), 9, 1);
    expect(await storage.cursor()).toBe(4);
  });

  it("tries to open again after it could not", async () => {
    const db = testDatabase();
    let tries = 0;
    const storage = sqliteStorage({
      open: async () => {
        tries += 1;
        if (tries === 1) throw new Error("cannot open");
        return db;
      },
      newId: randomUUID,
    });
    await expect(storage.cursor()).rejects.toThrow("cannot open");
    expect(await storage.cursor()).toBe(0);
  });

  it("keeps a refusal as its change leaves the queue, until another person signs in", async () => {
    const db = testDatabase();
    const storage = storageOn(db);
    await storage.enqueue(create("a"));
    const [entry] = await storage.queue();
    await storage.settle([entry.seq], [{ mutation: entry.mutation, reason: "no", title: "a" }]);
    expect(await storage.queue()).toEqual([]);
    const refusals = () => db.getAllAsync("SELECT reason, title, notified FROM rejections", []);
    expect(await refusals()).toEqual([{ reason: "no", title: "a", notified: 0 }]);
    await storage.wipe();
    expect(await refusals()).toEqual([]);
  });

  it("keeps the person's clock and quiet hours, until another person signs in", async () => {
    const storage = storageOn(testDatabase());
    await storage.applyPage(page(2), 9, 1);
    expect(await storage.reminderSettings()).toBeUndefined();

    const settings = { timezone: "Asia/Kolkata", quietHours: { from: "22:00", to: "07:00" } };
    await storage.applyPage({ ...page(4), reminderSettings: settings }, 9, 1);
    await storage.applyPage(page(5), 9, 1);
    await storage.resetRecords();
    expect(await storage.reminderSettings()).toEqual(settings);

    const cleared = { ...settings, quietHours: null };
    await storage.applyPage({ ...page(6), reminderSettings: cleared }, 9, 1);
    expect(await storage.reminderSettings()).toEqual(cleared);
    await storage.wipe();
    expect(await storage.reminderSettings()).toBeUndefined();
  });

  it("records which version it is on", async () => {
    const db = testDatabase();
    await storageOn(db).cursor();
    expect(await db.getAllAsync("PRAGMA user_version", [])).toEqual([
      { user_version: MIGRATIONS.length },
    ]);
  });
});
