import { randomUUID } from "expo-crypto";
import { openDatabaseAsync } from "expo-sqlite";
import { SYNC_DB } from "./constants";
import { sqliteStorage } from "./storage";

export const syncStorage = sqliteStorage({
  open: () => openDatabaseAsync(SYNC_DB),
  newId: randomUUID,
});
