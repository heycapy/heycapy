import Storage from "expo-sqlite/kv-store";
import { LATEST_RELEASE, SEEN_RELEASE_KEY } from "./releases";

export function sawNews(): void {
  Storage.setItemSync(SEEN_RELEASE_KEY, LATEST_RELEASE);
}

// Nothing is new to someone who just got the app
export function hasNews(): boolean {
  const seen = Storage.getItemSync(SEEN_RELEASE_KEY);
  if (seen === null) sawNews();
  return seen !== null && seen !== LATEST_RELEASE;
}
