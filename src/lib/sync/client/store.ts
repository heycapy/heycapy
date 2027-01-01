import {
  META_CURSOR,
  META_DEVICE_ID,
  META_SCHEMA,
  META_STORE,
  META_USER_ID,
  QUEUE_STORE,
  REJECTIONS_STORE,
  RECORDS_BY_BUCKET,
  RECORDS_STORE,
  SYNC_DB,
  SYNC_DB_VERSION,
} from "./constants";
import { applyPage } from "@heycapy/core/sync/apply";
import type { PullPage } from "@heycapy/core/sync/wire";
import type { QueueEntry, StoredRecord } from "@heycapy/core/sync/types";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(SYNC_DB, SYNC_DB_VERSION);
    // Upgrades only ever add: the queue holds what the user typed and is never dropped
    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (event.oldVersion < 1) {
        const records = db.createObjectStore(RECORDS_STORE, { keyPath: "key" });
        records.createIndex(RECORDS_BY_BUCKET, "bucketId");
        db.createObjectStore(META_STORE);
      }
      if (event.oldVersion < 2) {
        db.createObjectStore(QUEUE_STORE, { keyPath: "seq", autoIncrement: true });
      }
      if (event.oldVersion < 3) {
        db.createObjectStore(REJECTIONS_STORE, { keyPath: "id", autoIncrement: true });
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      // A pending deleteDatabase (logout) or a newer version waits until every connection has closed
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("sync database is blocked"));
  });
}

export const requestResult = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

// A write counts once the transaction commits, not when its last request succeeds
export const committed = (transaction: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    transaction.onerror = () => reject(transaction.error);
  });

export async function withDatabase<T>(work: (db: IDBDatabase) => Promise<T>): Promise<T> {
  const db = await openDatabase();
  try {
    return await work(db);
  } finally {
    db.close();
  }
}

export function readMeta<T>(key: string): Promise<T | undefined> {
  return withDatabase((db) =>
    requestResult<T | undefined>(db.transaction(META_STORE).objectStore(META_STORE).get(key))
  );
}

export async function deviceId(): Promise<string> {
  const saved = await readMeta<string>(META_DEVICE_ID);
  if (saved) return saved;
  const made = crypto.randomUUID();
  await withDatabase((db) => {
    const transaction = db.transaction(META_STORE, "readwrite");
    transaction.objectStore(META_STORE).put(made, META_DEVICE_ID);
    return committed(transaction);
  });
  return made;
}

// Another person's cache and queue must not survive into this one's session
export function wipeLocalData(): Promise<void> {
  return withDatabase((db) => {
    const transaction = db.transaction([RECORDS_STORE, META_STORE, QUEUE_STORE], "readwrite");
    transaction.objectStore(RECORDS_STORE).clear();
    transaction.objectStore(META_STORE).clear();
    transaction.objectStore(QUEUE_STORE).clear();
    return committed(transaction);
  });
}

export function readRecords(): Promise<StoredRecord[]> {
  return withDatabase((db) =>
    requestResult<StoredRecord[]>(db.transaction(RECORDS_STORE).objectStore(RECORDS_STORE).getAll())
  );
}

// Read in one transaction: a sync between two reads would leave a change out of both
export function readSnapshot() {
  return withDatabase(async (db) => {
    const transaction = db.transaction([RECORDS_STORE, META_STORE, QUEUE_STORE]);
    const meta = transaction.objectStore(META_STORE);
    const [records, queue, cursor, userId] = await Promise.all([
      requestResult<StoredRecord[]>(transaction.objectStore(RECORDS_STORE).getAll()),
      requestResult<QueueEntry[]>(transaction.objectStore(QUEUE_STORE).getAll()),
      requestResult<number | undefined>(meta.get(META_CURSOR)),
      requestResult<number | undefined>(meta.get(META_USER_ID)),
    ]);
    return { records, queue, cursor, userId };
  });
}

// The page, the new cursor and the entries it settles commit together: a crash between them would
// replay or skip changes
export function applyPullPage(
  page: PullPage,
  userId: number,
  schema: number,
  settles: number[] = []
): Promise<void> {
  return withDatabase((db) => {
    const transaction = db.transaction([RECORDS_STORE, META_STORE, QUEUE_STORE], "readwrite");
    for (const seq of settles) transaction.objectStore(QUEUE_STORE).delete(seq);
    const records = transaction.objectStore(RECORDS_STORE);
    const meta = transaction.objectStore(META_STORE);
    // Reading, deciding and writing in one transaction: nothing can change the rows in between
    records.getAll().onsuccess = (event) => {
      const existing = (event.target as IDBRequest<StoredRecord[]>).result;
      const { puts, deletes } = applyPage(existing, page, userId);
      for (const key of deletes) records.delete(key);
      for (const row of puts) records.put(row);
      meta.put(page.cursor, META_CURSOR);
      meta.put(schema, META_SCHEMA);
      meta.put(userId, META_USER_ID);
    };
    return committed(transaction);
  });
}

// A download from cursor 0: the cache goes, whatever the device has queued stays
export function resetRecords(schema?: number): Promise<void> {
  return withDatabase((db) => {
    const transaction = db.transaction([RECORDS_STORE, META_STORE], "readwrite");
    transaction.objectStore(RECORDS_STORE).clear();
    const meta = transaction.objectStore(META_STORE);
    meta.put(0, META_CURSOR);
    if (schema !== undefined) meta.put(schema, META_SCHEMA);
    return committed(transaction);
  });
}

export function clearSyncData(): Promise<void> {
  return new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(SYNC_DB);
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
}
