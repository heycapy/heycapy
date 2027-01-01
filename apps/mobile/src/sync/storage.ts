import { applyPage } from "@heycapy/core/sync/apply";
import type { SyncStorage } from "@heycapy/core/sync/ports";
import { planEnqueue } from "@heycapy/core/sync/queue";
import type {
  NewMutation,
  QueueEntry,
  StoredRecord,
  StoredRejection,
} from "@heycapy/core/sync/types";
import type { WireReminderSettings } from "@heycapy/core/sync/wire";
import { META } from "./constants";
import { oneAtATime, type Database } from "./database";

type MetaKey = (typeof META)[keyof typeof META];

// What the screens need on top of what the engine asks for
export type PhoneStorage = SyncStorage & {
  rejections(): Promise<Refusal[]>;
  dismissRejections(ids: number[]): Promise<void>;
  // undefined until a server that sends them has answered
  reminderSettings(): Promise<WireReminderSettings | undefined>;
};
export type Refusal = Pick<StoredRejection, "id" | "title" | "reason">;

type SqliteStorageOptions = { open: () => Promise<Database>; newId: () => string };

async function readMeta<T>(db: Database, key: MetaKey): Promise<T | undefined> {
  const [row] = await db.getAllAsync<{ value: string }>("SELECT value FROM meta WHERE key = ?", [
    key,
  ]);
  return row && (JSON.parse(row.value) as T);
}

async function writeMeta(db: Database, key: MetaKey, value: unknown): Promise<void> {
  await db.runAsync("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)", [
    key,
    JSON.stringify(value),
  ]);
}

async function readRecords(db: Database): Promise<StoredRecord[]> {
  const rows = await db.getAllAsync<{ data: string }>("SELECT data FROM records ORDER BY key", []);
  return rows.map((row) => JSON.parse(row.data) as StoredRecord);
}

async function readQueue(db: Database): Promise<QueueEntry[]> {
  const rows = await db.getAllAsync<{ seq: number; sent: number; mutation: string }>(
    "SELECT seq, sent, mutation FROM queue ORDER BY seq",
    []
  );
  return rows.map(({ seq, sent, mutation }) => ({
    seq,
    sent: sent === 1,
    mutation: JSON.parse(mutation) as NewMutation,
  }));
}

async function removeFromQueue(db: Database, seqs: number[]): Promise<void> {
  await db.runAsync("DELETE FROM queue WHERE seq IN (SELECT value FROM json_each(?))", [
    JSON.stringify(seqs),
  ]);
}

export function sqliteStorage({ open, newId }: SqliteStorageOptions): PhoneStorage {
  const { read, write } = oneAtATime(open);

  return {
    deviceId: () =>
      write(async (db) => {
        const saved = await readMeta<string>(db, META.deviceId);
        if (saved) return saved;
        const made = newId();
        await writeMeta(db, META.deviceId, made);
        return made;
      }),
    owner: () => read((db) => readMeta<number>(db, META.userId)),
    cursor: () => read(async (db) => (await readMeta<number>(db, META.cursor)) ?? 0),
    schema: () => read((db) => readMeta<number>(db, META.schema)),
    records: () => read(readRecords),
    queue: () => read(readQueue),
    reminderSettings: () => read((db) => readMeta<WireReminderSettings>(db, META.reminderSettings)),
    rejections: () =>
      read((db) =>
        db.getAllAsync<Refusal>("SELECT id, title, reason FROM rejections ORDER BY id", [])
      ),

    dismissRejections: (ids) =>
      write(async (db) => {
        await db.runAsync("DELETE FROM rejections WHERE id IN (SELECT value FROM json_each(?))", [
          JSON.stringify(ids),
        ]);
      }),

    wipe: () =>
      write((db) =>
        db.execAsync(
          "DELETE FROM records; DELETE FROM meta; DELETE FROM queue; DELETE FROM rejections;"
        )
      ),

    applyPage: (page, userId, schema, settles = []) =>
      write(async (db) => {
        const { puts, deletes } = applyPage(await readRecords(db), page, userId);
        await db.runAsync("DELETE FROM records WHERE key IN (SELECT value FROM json_each(?))", [
          JSON.stringify(deletes),
        ]);
        await db.runAsync(
          `INSERT OR REPLACE INTO records (key, data)
           SELECT json_extract(value, '$.key'), value FROM json_each(?)`,
          [JSON.stringify(puts)]
        );
        await removeFromQueue(db, settles);
        await writeMeta(db, META.cursor, page.cursor);
        await writeMeta(db, META.schema, schema);
        await writeMeta(db, META.userId, userId);
        if (page.reminderSettings) {
          await writeMeta(db, META.reminderSettings, page.reminderSettings);
        }
      }),

    resetRecords: (schema) =>
      write(async (db) => {
        await db.execAsync("DELETE FROM records");
        await writeMeta(db, META.cursor, 0);
        if (schema !== undefined) await writeMeta(db, META.schema, schema);
      }),

    enqueue: (mutation) =>
      write(async (db) => {
        const plan = planEnqueue(await readQueue(db), mutation);
        await removeFromQueue(db, plan.remove);
        for (const entry of plan.put) {
          await db.runAsync("UPDATE queue SET mutation = ? WHERE seq = ?", [
            JSON.stringify(entry.mutation),
            entry.seq,
          ]);
        }
        if (plan.add) {
          await db.runAsync("INSERT INTO queue (mutation) VALUES (?)", [JSON.stringify(plan.add)]);
        }
      }),

    markSent: (seqs) =>
      write(async (db) => {
        const firstSent = (await readQueue(db)).filter((e) => !e.sent && seqs.includes(e.seq));
        await db.runAsync(
          "UPDATE queue SET sent = 1 WHERE seq IN (SELECT value FROM json_each(?))",
          [JSON.stringify(seqs)]
        );
        return firstSent.map((e) => e.seq);
      }),

    renewDevice: (seqs) =>
      write(async (db) => {
        const queued = (await readQueue(db)).some((e) => seqs.includes(e.seq));
        if (queued) await writeMeta(db, META.deviceId, newId());
      }),

    settle: (seqs, rejections) =>
      write(async (db) => {
        await removeFromQueue(db, seqs);
        for (const { mutation, reason, title } of rejections) {
          await db.runAsync("INSERT INTO rejections (mutation, reason, title) VALUES (?, ?, ?)", [
            JSON.stringify(mutation),
            reason,
            title,
          ]);
        }
      }),

    cancelUnsentDelete: (itemId) =>
      write(async (db) => {
        const pending = (await readQueue(db)).find(
          (e) => !e.sent && e.mutation.type === "item.delete" && e.mutation.id === itemId
        );
        if (pending) await removeFromQueue(db, [pending.seq]);
        return pending !== undefined;
      }),
  };
}
