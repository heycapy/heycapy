import { useMemo, useSyncExternalStore } from "react";
import Storage from "expo-sqlite/kv-store";
import {
  ADD_SIZES,
  BAR_BUTTONS,
  BOTTOM_BAR_KEY,
  BUCKET_SIZES,
  HIDDEN_AT_FIRST,
  HIDEABLE_BUTTONS,
  SIZES_AT_FIRST,
  type BarButton,
  type BarSizes,
} from "./constants";

export type BottomBarChoice = { order: BarButton[]; hidden: BarButton[]; sizes: BarSizes };

const listeners = new Set<() => void>();

const field = (saved: unknown, key: string): unknown =>
  typeof saved === "object" && saved ? Reflect.get(saved, key) : undefined;

const listed = (saved: unknown, key: string): unknown[] => {
  const list = field(saved, key);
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
  const sizes = field(saved, "sizes");
  return {
    order,
    hidden: HIDEABLE_BUTTONS.filter(isHidden),
    sizes: {
      lists: BUCKET_SIZES.find((size) => size === field(sizes, "lists")) ?? SIZES_AT_FIRST.lists,
      add: ADD_SIZES.find((size) => size === field(sizes, "add")) ?? SIZES_AT_FIRST.add,
    },
  };
}

const savedJson = () => Storage.getItemSync(BOTTOM_BAR_KEY);
export const bottomBar = (): BottomBarChoice => readBottomBar(savedJson());

function save(choice: BottomBarChoice) {
  Storage.setItemSync(BOTTOM_BAR_KEY, JSON.stringify(choice));
  listeners.forEach((listener) => listener());
}

export const shownButtons = ({ order, hidden }: BottomBarChoice): BarButton[] =>
  order.filter((button) => !hidden.includes(button));

// `to` counts only the buttons in the bar. The hidden ones keep their places
export function moveBarButton(button: BarButton, to: number): void {
  const bar = bottomBar();
  const shown = shownButtons(bar).filter((each) => each !== button);
  shown.splice(to, 0, button);
  const order = bar.order.map((each) =>
    bar.hidden.includes(each) ? each : (shown.shift() ?? each)
  );
  save({ ...bar, order });
}

export function showBarButton(button: BarButton, shown: boolean): void {
  const bar = bottomBar();
  const others = bar.hidden.filter((each) => each !== button);
  save({ ...bar, hidden: shown ? others : [...others, button] });
}

export function sizeBar(sizes: Partial<BarSizes>): void {
  const bar = bottomBar();
  save({ ...bar, sizes: { ...bar.sizes, ...sizes } });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function useBottomBar(): BottomBarChoice {
  const json = useSyncExternalStore(subscribe, savedJson);
  return useMemo(() => readBottomBar(json), [json]);
}
