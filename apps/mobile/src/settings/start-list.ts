import Storage from "expo-sqlite/kv-store";
import { TODAY } from "@/buckets/constants";
import { LAST_LIST_KEY, START_LIST_KEY, START_LISTS, type StartList } from "./constants";

export function savedStartList(): StartList {
  const saved = Storage.getItemSync(START_LIST_KEY);
  return START_LISTS.find((choice) => choice === saved) ?? "today";
}

export function saveStartList(choice: StartList): void {
  Storage.setItemSync(START_LIST_KEY, choice);
}

// Kept whatever is picked, so that picking "last used" works from the next start
export function saveLastList(list: string): void {
  Storage.setItemSync(LAST_LIST_KEY, list);
}

export function firstList(): string {
  if (savedStartList() === "today") return TODAY;
  return Storage.getItemSync(LAST_LIST_KEY) ?? TODAY;
}
