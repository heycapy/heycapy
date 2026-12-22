import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { indexedDbStorage } from "@/lib/sync/client/storage";
import { describeSyncStorage } from "../../../contract/sync-storage";

describeSyncStorage("IndexedDB", () => {
  globalThis.indexedDB = new IDBFactory();
  return indexedDbStorage;
});
