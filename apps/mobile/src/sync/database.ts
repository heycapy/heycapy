import { MIGRATIONS } from "./constants";

// The part of expo-sqlite's database the storage uses, so tests can run it on another SQLite
export type Database = {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: (string | number | null)[]): Promise<unknown>;
  getAllAsync<T>(sql: string, params: (string | number | null)[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

export type Access = {
  read<T>(work: (db: Database) => Promise<T>): Promise<T>;
  write<T>(work: (db: Database) => Promise<T>): Promise<T>;
};

async function migrate(db: Database): Promise<void> {
  await db.execAsync("PRAGMA journal_mode = WAL");
  const [{ user_version: version }] = await db.getAllAsync<{ user_version: number }>(
    "PRAGMA user_version",
    []
  );
  for (const [index, sql] of MIGRATIONS.entries()) {
    if (index < version) continue;
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
      await db.execAsync(`PRAGMA user_version = ${index + 1}`);
    });
  }
}

// Expo's transactions take in any query that runs while they are open, so everything goes through
// here one at a time
export function oneAtATime(open: () => Promise<Database>): Access {
  let opened: Database | undefined;
  let last: Promise<unknown> = Promise.resolve();

  async function database(): Promise<Database> {
    if (opened) return opened;
    const db = await open();
    await migrate(db);
    opened = db;
    return db;
  }

  function read<T>(work: (db: Database) => Promise<T>): Promise<T> {
    const run = last.then(async () => work(await database()));
    // Whoever asked gets the error; the next in line runs either way
    last = run.catch(() => undefined);
    return run;
  }

  return {
    read,
    write: <T>(work: (db: Database) => Promise<T>) =>
      read((db) => {
        let result: Promise<T>;
        return db
          .withTransactionAsync(async () => {
            result = work(db);
            await result;
          })
          .then(() => result);
      }),
  };
}
