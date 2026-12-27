import Storage from "expo-sqlite/kv-store";
import { DEFAULT_LOOK, LOOK_STORAGE_KEY, LOOKS, type Look } from "./constants";

export function savedLook(): Look {
  const saved = Storage.getItemSync(LOOK_STORAGE_KEY);
  return LOOKS.find((look) => look === saved) ?? DEFAULT_LOOK;
}

export function saveLook(look: Look): void {
  Storage.setItemSync(LOOK_STORAGE_KEY, look);
}
