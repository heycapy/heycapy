import type { SyncedItem } from "@heycapy/core/items/list";
import type { NewMutation } from "@heycapy/core/sync/types";
import { UNDO_MS } from "./constants";
import { undoRemindLater } from "./later";

export type Notice = {
  kind: "done" | "deleted" | "reminder moved" | "moved to tomorrow";
  // As it was before
  item: SyncedItem;
  // Only sent once the time to undo is over
  held?: NewMutation;
};
type Change = (mutation: NewMutation) => Promise<boolean>;

// The last thing done to an item, while it can still be undone. A delete and a move are held
// until then: the server can't bring an item back for the phone, and a late item given its old date
// back would send its late alert again
export function createUndoStore(change: Change, onFailed: () => void) {
  let notice: Notice | null = null;
  let sending: Notice | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  function show(next: Notice | null) {
    clearTimeout(timer);
    notice = next;
    if (next) timer = setTimeout(() => void settle(), UNDO_MS);
    listeners.forEach((listener) => listener());
  }

  async function send(mutation: NewMutation): Promise<boolean> {
    const saved = await change(mutation);
    if (!saved) onFailed();
    return saved;
  }

  // Shown until it is kept on the phone, so a deleted item never flashes back into the list
  async function settle(): Promise<void> {
    const settled = notice;
    if (!settled || sending === settled) return;
    clearTimeout(timer);
    if (settled.held) {
      sending = settled;
      await send(settled.held);
      sending = null;
    }
    if (notice === settled) show(null);
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getNotice: () => notice,
    settle,
    // Before anything else changes that item
    async settleItem(id: string) {
      if (notice?.item.id === id) await settle();
    },
    async done(item: SyncedItem) {
      await settle();
      show({ kind: "done", item });
    },
    async remove(item: SyncedItem) {
      await settle();
      show({ kind: "deleted", item, held: { type: "item.delete", id: item.id } });
    },
    async movedToTomorrow(item: SyncedItem, held: NewMutation) {
      await settle();
      show({ kind: "moved to tomorrow", item, held });
    },
    async reminderMoved(item: SyncedItem) {
      await settle();
      show({ kind: "reminder moved", item });
    },
    async undo() {
      const undone = notice;
      if (!undone || sending === undone) return;
      show(null);
      if (undone.kind === "done") {
        await send({
          type: "item.patch",
          id: undone.item.id,
          patch: { status: undone.item.status },
        });
      }
      if (undone.kind === "reminder moved") await send(undoRemindLater(undone.item, new Date()));
    },
  };
}

export type UndoStore = ReturnType<typeof createUndoStore>;
