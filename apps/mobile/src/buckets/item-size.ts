import { useSyncExternalStore } from "react";
import Storage from "expo-sqlite/kv-store";
import { DEFAULT_ITEM_SIZE, ITEM_SIZE_KEY, ITEM_SIZES, type ItemSize } from "./constants";

const listeners = new Set<() => void>();

export function savedItemSize(): ItemSize {
  const saved = Storage.getItemSync(ITEM_SIZE_KEY);
  return ITEM_SIZES.find((size) => size === saved) ?? DEFAULT_ITEM_SIZE;
}

export function saveItemSize(size: ItemSize): void {
  Storage.setItemSync(ITEM_SIZE_KEY, size);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useItemSize = (): ItemSize => useSyncExternalStore(subscribe, savedItemSize);
