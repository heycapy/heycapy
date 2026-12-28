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
import { browserTimezone } from "@heycapy/core/time/editor";
import type { When } from "@/item-form/when";
import { useSync } from "@/sync/SyncProvider";
import type { Snapshot } from "@/sync/snapshot";
import { CHANGE_FAILED, NOT_BROUGHT_BACK } from "./constants";
import { withChange } from "./items";
import { momentName } from "./move";
import { playTickSound, prepareTickSound } from "./tick-sound";
import { useBringBack } from "./useBringBack";
import { createUndoStore, type Notice, type UndoStore } from "./undo-store";

type ItemActions = Pick<UndoStore, "remove" | "undo" | "dismiss" | "settleItem" | "bucketGone"> & {
  // What the lists show: with a change that is still held for undo
  snapshot: Snapshot | undefined;
  notice: Notice | null;
  toggle: (item: SyncedItem) => Promise<void>;
  move: (item: SyncedItem, when: When) => Promise<void>;
};

const Context = createContext<ItemActions | null>(null);

export function useItemActions(): ItemActions {
  const value = use(Context);
  if (!value) throw new Error("useItemActions needs an ItemActionsProvider above it");
  return value;
}

export function ItemActionsProvider({ children }: PropsWithChildren) {
  const { snapshot, change } = useSync();
  const bringBack = useBringBack();
  const [store] = useState(() =>
    createUndoStore(
      change,
      () => Alert.alert(CHANGE_FAILED),
      async (bucketId) => {
        const problem = await bringBack(bucketId);
        if (problem) Alert.alert(NOT_BROUGHT_BACK, problem);
      }
    )
  );
  const notice = useSyncExternalStore(store.subscribe, store.getNotice);

  useEffect(() => {
    // The app may not come back from the background
    const listener = AppState.addEventListener("change", (now) => {
      if (now === "background") void store.settle();
    });
    return () => listener.remove();
  }, [store]);

  useEffect(prepareTickSound, []);

  const held = notice?.kind === "bucket" ? undefined : notice?.held;
  const shown = useMemo(
    () => (snapshot && held ? withChange(snapshot, held) : snapshot),
    [snapshot, held]
  );

  async function toggle(item: SyncedItem) {
    const done = item.status === ITEM_STATUS.completed;
    if (!done) playTickSound();
    await store.settleItem(item.id);
    const status = done ? ITEM_STATUS.active : ITEM_STATUS.completed;
    const saved = await change({ type: "item.patch", id: item.id, patch: { status } });
    if (!saved) Alert.alert(CHANGE_FAILED);
    else if (done) await store.settle();
    else await store.done(item);
  }

  async function move(item: SyncedItem, when: When) {
    const zone = browserTimezone();
    await store.moved(
      item,
      { type: "item.move", id: item.id, deadline: when, clock: zone },
      momentName(when, zone, new Date())
    );
  }

  const { remove, undo, dismiss, settleItem, bucketGone } = store;
  return (
    <Context
      value={{
        snapshot: shown,
        notice,
        toggle,
        move,
        remove,
        undo,
        dismiss,
        settleItem,
        bucketGone,
      }}
    >
      {children}
    </Context>
  );
}
