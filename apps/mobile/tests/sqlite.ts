import Sqlite from "better-sqlite3";
import type { Database } from "@/sync/database";

// expo-sqlite only runs on a phone. This gives better-sqlite3 the same calls, each finishing on a
// later tick as they do there
export function testDatabase(file = ":memory:"): Database {
  const db = new Sqlite(file);
  const later = () => new Promise<void>((resolve) => setImmediate(resolve));

  const execAsync = async (sql: string) => {
    await later();
    db.exec(sql);
  };

  return {
    execAsync,
    async runAsync(sql, params) {
      await later();
      return db.prepare(sql).run(...params);
    },
    async getAllAsync<T>(sql: string, params: (string | number | null)[]) {
      await later();
      return db.prepare(sql).all(...params) as T[];
    },
    async withTransactionAsync(task) {
      try {
        await execAsync("BEGIN");
        await task();
        await execAsync("COMMIT");
      } catch (error) {
        await execAsync("ROLLBACK").catch(() => undefined);
        throw error;
      }
    },
  };
}
