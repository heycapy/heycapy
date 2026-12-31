import { requireOptionalNativeModule } from "expo";

type WidgetsModule = {
  show(lists: string): Promise<void>;
  clear(): Promise<void>;
  ticks(): Promise<WidgetTick[]>;
  tickSaved(item: string, at: number): Promise<void>;
  addListener(event: "onTick", listener: () => void): { remove(): void };
};

// An item ticked on the widget, or unticked again
export type WidgetTick = { item: string; done: boolean; at: number };

// Only in a build of our own for an iPhone
const widgets = requireOptionalNativeModule<WidgetsModule>("Widgets");

let shown: string | undefined;

export const hasWidgets = widgets !== null;

// The phone only draws a widget again so often, so the same lists are not sent twice
export async function showLists(lists: string): Promise<void> {
  if (lists === shown) return;
  shown = lists;
  try {
    await widgets?.show(lists);
  } catch (error) {
    shown = undefined;
    throw error;
  }
}

export async function clearLists(): Promise<void> {
  shown = undefined;
  await widgets?.clear();
}

// Those that aren't saved yet
export const waitingTicks = async () => (await widgets?.ticks()) ?? [];

export async function tickSaved({ item, at }: WidgetTick): Promise<void> {
  await widgets?.tickSaved(item, at);
}

export function onWidgetTick(listener: () => void): () => void {
  const subscription = widgets?.addListener("onTick", listener);
  return () => subscription?.remove();
}
