import {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import { Alert, AppState } from "react-native";
import { ITEM_STATUS } from "@heycapy/core/items/constants";
import type { SyncedItem } from "@heycapy/core/items/list";
import type { QuickRemindChoice } from "@heycapy/core/reminders/constants";
import { quickRemindAt } from "@heycapy/core/reminders/later";
import { browserTimezone } from "@heycapy/core/time/editor";
import { useSync } from "@/sync/SyncProvider";
import type { Snapshot } from "@/sync/snapshot";
import { CHANGE_FAILED } from "./constants";
import { withoutItem } from "./items";
import { remindLater } from "./later";
import { createUndoStore, type Notice, type UndoStore } from "./undo-store";

type ItemActions = Pick<UndoStore, "remove" | "undo"> & {
  // What the lists show: an item being deleted is already out of it
  snapshot: Snapshot | undefined;
  notice: Notice | null;
  toggle: (item: SyncedItem) => Promise<void>;
  remindAgain: (item: SyncedItem, choice: QuickRemindChoice) => Promise<void>;
};

const Context = createContext<ItemActions | null>(null);

export function useItemActions(): ItemActions {
  const value = use(Context);
  if (!value) throw new Error("useItemActions needs an ItemActionsProvider above it");
  return value;
}

export function ItemActionsProvider({ children }: PropsWithChildren) {
  const { snapshot, change } = useSync();
  const [store] = useState(() => createUndoStore(change, () => Alert.alert(CHANGE_FAILED)));
  const notice = useSyncExternalStore(store.subscribe, store.getNotice);

  useEffect(() => {
    // The app may not come back from the background
    const listener = AppState.addEventListener("change", (now) => {
      if (now === "background") void store.settle();
    });
    return () => listener.remove();
  }, [store]);

  const deletedId = notice?.kind === "deleted" ? notice.item.id : null;
  const shown = useMemo(
    () => (snapshot && deletedId !== null ? withoutItem(snapshot, deletedId) : snapshot),
    [snapshot, deletedId]
  );

  async function toggle(item: SyncedItem) {
    const done = item.status === ITEM_STATUS.completed;
    const status = done ? ITEM_STATUS.active : ITEM_STATUS.completed;
    const saved = await change({ type: "item.patch", id: item.id, patch: { status } });
    if (!saved) Alert.alert(CHANGE_FAILED);
    else if (done) await store.settle();
    else await store.done(item);
  }

  async function remindAgain(item: SyncedItem, choice: QuickRemindChoice) {
    const zone = browserTimezone();
    const at = quickRemindAt(choice, new Date(), zone);
    for (const mutation of remindLater(item, at, zone)) {
      if (!(await change(mutation))) return Alert.alert(CHANGE_FAILED);
    }
    await store.reminderMoved(item);
  }

  const { remove, undo } = store;
  return (
    <Context value={{ snapshot: shown, notice, toggle, remindAgain, remove, undo }}>
      {children}
    </Context>
  );
}
