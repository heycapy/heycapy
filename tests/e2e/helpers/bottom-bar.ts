import Database from "better-sqlite3";
import { specUserEmail } from "./auth";
import { E2E_DATABASE_FILE } from "./env";

// Capy is out of the bar on phones until someone turns it on in tweaks
export function showCapyOnPhones(spec: string): void {
  const db = new Database(E2E_DATABASE_FILE);
  db.prepare(
    "update user_settings set bar_capy = 1 where user_id = (select id from users where email = ?)"
  ).run(specUserEmail(spec));
  db.close();
}
