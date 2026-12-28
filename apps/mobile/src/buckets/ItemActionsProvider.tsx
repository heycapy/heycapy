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
import { withChange } from "./items";
import { moveToTomorrow, remindLater } from "./later";
import { createUndoStore, type Notice, type UndoStore } from "./undo-store";

type ItemActions = Pick<UndoStore, "remove" | "undo" | "settleItem"> & {
  // What the lists show: with a change that is still held for undo
  snapshot: Snapshot | undefined;
  notice: Notice | null;
  toggle: (item: SyncedItem) => Promise<void>;
  later: (item: SyncedItem, choice: QuickRemindChoice) => Promise<void>;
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

  const held = notice?.held;
  const shown = useMemo(
    () => (snapshot && held ? withChange(snapshot, held) : snapshot),
    [snapshot, held]
  );

  async function toggle(item: SyncedItem) {
    await store.settleItem(item.id);
    const done = item.status === ITEM_STATUS.completed;
    const status = done ? ITEM_STATUS.active : ITEM_STATUS.completed;
    const saved = await change({ type: "item.patch", id: item.id, patch: { status } });
    if (!saved) Alert.alert(CHANGE_FAILED);
    else if (done) await store.settle();
    else await store.done(item);
  }

  async function later(item: SyncedItem, choice: QuickRemindChoice) {
    await store.settleItem(item.id);
    const [zone, now] = [browserTimezone(), new Date()];
    if (choice === "tomorrow") {
      return store.movedToTomorrow(item, moveToTomorrow(item, zone, now));
    }
    const at = quickRemindAt(choice, now, zone);
    for (const mutation of remindLater(item, at, zone)) {
      if (!(await change(mutation))) return Alert.alert(CHANGE_FAILED);
    }
    await store.reminderMoved(item);
  }

  const { remove, undo, settleItem } = store;
  return (
    <Context value={{ snapshot: shown, notice, toggle, later, remove, undo, settleItem }}>
      {children}
    </Context>
  );
}
