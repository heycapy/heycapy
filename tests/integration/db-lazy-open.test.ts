import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { sql } from "drizzle-orm";
import { afterEach, expect, it, vi } from "vitest";

const original = process.env.DATABASE_URL;
const dirs: string[] = [];

afterEach(() => {
  process.env.DATABASE_URL = original;
  vi.resetModules();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

// `next build` loads every route in several workers at once; if loading opened the database they
// would race to switch the fresh file to WAL and one fails with SQLITE_BUSY
it("opens the database on first use, not when the module loads", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "heycapy-lazy-"));
  dirs.push(dir);
  const file = path.join(dir, "lazy.db");
  process.env.DATABASE_URL = `file:${file}`;
  vi.resetModules();

  const { db } = await import("@/lib/db");
  expect(existsSync(file)).toBe(false);

  expect(db.all(sql`select 1 as one`)).toEqual([{ one: 1 }]);
  expect(existsSync(file)).toBe(true);
});
