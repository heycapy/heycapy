import { useSyncExternalStore } from "react";
import Storage from "expo-sqlite/kv-store";
import { CAPY_BUTTON_KEY } from "./constants";

const HIDDEN = "hidden";
const listeners = new Set<() => void>();

export const capyButtonShown = (): boolean => Storage.getItemSync(CAPY_BUTTON_KEY) !== HIDDEN;

export function showCapyButton(shown: boolean): void {
  Storage.setItemSync(CAPY_BUTTON_KEY, shown ? "shown" : HIDDEN);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useCapyButton = (): boolean => useSyncExternalStore(subscribe, capyButtonShown);
