import { requireOptionalNativeModule } from "expo";

type WidgetsModule = {
  show(lists: string): Promise<void>;
  clear(): Promise<void>;
};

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
