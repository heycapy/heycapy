import type { SyncedItem } from "@heycapy/core/items/list";
import type { NewMutation } from "@heycapy/core/sync/types";
import { UNDO_MS } from "./constants";
import { undoRemindLater } from "./later";

// `item` is as it was before
export type Notice = { kind: "done" | "deleted" | "reminder moved"; item: SyncedItem };
type Change = (mutation: NewMutation) => Promise<boolean>;

// The last thing done to an item, while it can still be undone. A delete is only sent once that
// time is over: the server can't bring an item back for the phone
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
    if (settled.kind === "deleted") {
      sending = settled;
      await send({ type: "item.delete", id: settled.item.id });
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
    async done(item: SyncedItem) {
      await settle();
      show({ kind: "done", item });
    },
    async remove(item: SyncedItem) {
      await settle();
      show({ kind: "deleted", item });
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
