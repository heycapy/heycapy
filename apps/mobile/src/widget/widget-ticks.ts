import { ITEM_STATUS } from "@heycapy/core/items/constants";
import type { NewMutation } from "@heycapy/core/sync/types";
import { tickSaved, waitingTicks } from "./widget";

// One that couldn't be saved waits for the next time
export async function saveWidgetTicks(
  items: Set<string>,
  change: (mutation: NewMutation) => Promise<boolean>
): Promise<void> {
  for (const tick of await waitingTicks()) {
    const status = tick.done ? ITEM_STATUS.completed : ITEM_STATUS.active;
    const saved =
      !items.has(tick.item) ||
      (await change({ type: "item.patch", id: tick.item, patch: { status } }));
    if (saved) await tickSaved(tick);
  }
}
