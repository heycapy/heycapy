import { useSyncExternalStore } from "react";
import Storage from "expo-sqlite/kv-store";

// One of a few options, kept on this phone only
export function storedChoice<Choice extends string>(
  key: string,
  options: readonly Choice[],
  standard: Choice
) {
  const listeners = new Set<() => void>();
  const saved = (): Choice => {
    const value = Storage.getItemSync(key);
    return options.find((option) => option === value) ?? standard;
  };
  const save = (choice: Choice): void => {
    Storage.setItemSync(key, choice);
    listeners.forEach((listener) => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  const useChoice = (): Choice => useSyncExternalStore(subscribe, saved);
  return { saved, save, useChoice };
}
