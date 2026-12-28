import { useMemo, useSyncExternalStore } from "react";
import Storage from "expo-sqlite/kv-store";
import {
  BAR_BUTTONS,
  BOTTOM_BAR_KEY,
  HIDDEN_AT_FIRST,
  HIDEABLE_BUTTONS,
  type BarButton,
} from "./constants";

export type BottomBarChoice = { order: BarButton[]; hidden: BarButton[] };

const listeners = new Set<() => void>();

const listed = (saved: unknown, key: string): unknown[] => {
  const list: unknown = typeof saved === "object" && saved ? Reflect.get(saved, key) : undefined;
  return Array.isArray(list) ? list : [];
};

function parse(json: string | null): unknown {
  try {
    return JSON.parse(json ?? "null");
  } catch {
    return null;
  }
}

export const canHide = (button: BarButton): boolean => HIDEABLE_BUTTONS.includes(button);

export function readBottomBar(json: string | null): BottomBarChoice {
  const saved = parse(json);
  const order = [...new Set(listed(saved, "order"))].flatMap(
    (each) => BAR_BUTTONS.find((button) => button === each) ?? []
  );
  const added = BAR_BUTTONS.filter((button) => !order.includes(button));
  // One the app got after the order was saved goes behind the one it usually follows
  BAR_BUTTONS.forEach((button, index) => {
    if (order.includes(button)) return;
    order.splice(index === 0 ? 0 : order.indexOf(BAR_BUTTONS[index - 1]) + 1, 0, button);
  });
  const hidden = listed(saved, "hidden");
  const isHidden = (button: BarButton) =>
    added.includes(button) ? HIDDEN_AT_FIRST.includes(button) : hidden.includes(button);
  return { order, hidden: HIDEABLE_BUTTONS.filter(isHidden) };
}

const savedJson = () => Storage.getItemSync(BOTTOM_BAR_KEY);
export const bottomBar = (): BottomBarChoice => readBottomBar(savedJson());

function save(choice: BottomBarChoice) {
  Storage.setItemSync(BOTTOM_BAR_KEY, JSON.stringify(choice));
  listeners.forEach((listener) => listener());
}

export function moveBarButton(button: BarButton, to: number): void {
  const { order, hidden } = bottomBar();
  const next = order.filter((each) => each !== button);
  next.splice(to, 0, button);
  save({ order: next, hidden });
}

export function showBarButton(button: BarButton, shown: boolean): void {
  const { order, hidden } = bottomBar();
  const others = hidden.filter((each) => each !== button);
  save({ order, hidden: shown ? others : [...others, button] });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function useBottomBar(): BottomBarChoice {
  const json = useSyncExternalStore(subscribe, savedJson);
  return useMemo(() => readBottomBar(json), [json]);
}
