import { ITEM_STATUS } from "@heycapy/core/items/constants";
import type { NewMutation } from "@heycapy/core/sync/types";
import { clearTick, tickedItems } from "./alarms";

// Marks what was ticked on the lock screen as done. One that couldn't be saved waits for the next time
export async function saveTicks(
  openItems: Set<string>,
  change: (mutation: NewMutation) => Promise<boolean>
): Promise<void> {
  for (const id of await tickedItems()) {
    const saved =
      !openItems.has(id) ||
      (await change({ type: "item.patch", id, patch: { status: ITEM_STATUS.completed } }));
    if (saved) await clearTick(id);
  }
}
