import type { ItemId } from "@/types/ids";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

type UIStore = {
  createBucketOpen: boolean;
  openCreateBucket: () => void;
  closeCreateBucket: () => void;

  refreshTick: number;
  tickRefresh: () => void;

  // bumped whenever a list of items loads, so the tabs' late marks follow edits made here too
  itemsLoaded: number;
  markItemsLoaded: () => void;

  offline: boolean;
  setOffline: (offline: boolean) => void;
  // The server no longer speaks the version of sync this page was built with
  syncOutdated: boolean;
  setSyncOutdated: (outdated: boolean) => void;

  // set when this browser session had no saved place, so the open place may come from the account
  freshSession: boolean;
  endFreshSession: () => void;

  activeBucketId: number | null;
  setActiveBucketId: (id: number) => void;

  newBucketId: number | null;
  selectNewBucket: (id: number) => void;
  clearNewBucket: () => void;

  todayOpen: boolean;
  openToday: () => void;

  // only the open bucket's name, items and add button; today isn't a bucket, so it leaves today
  focusMode: boolean;
  setFocusMode: (on: boolean) => void;

  // bumped to open the new item row from outside the buckets, e.g. a guide hint
  addItemRequest: number;
  requestAddItem: () => void;

  // a guide hint asking for the open bucket's members, kept until a bucket view picks it up
  membersRequested: boolean;
  requestMembers: () => void;
  clearMembersRequest: () => void;

  // the ⚙ on the active bucket's tab, kept until that bucket's view picks it up; it names the
  // bucket so a view still fading out after a tab switch leaves it alone
  settingsRequestedId: number | null;
  requestBucketSettings: (id: number) => void;
  clearSettingsRequest: () => void;

  lastAddedItemId: ItemId | null;
  markAdded: (id: ItemId) => void;
  clearAdded: (id: ItemId) => void;

  highlightedItemId: ItemId | null;
  openItem: (bucketId: number | null, itemId: ItemId) => void;
  clearHighlight: (itemId: ItemId) => void;

  joinOpen: boolean;
  setJoinOpen: (open: boolean) => void;
};

export const useUIStore = create<UIStore>()(
  persist(
    (set) => ({
      lastAddedItemId: null,
      markAdded: (id) => set({ lastAddedItemId: id }),
      clearAdded: (id) => set((s) => (s.lastAddedItemId === id ? { lastAddedItemId: null } : {})),

      highlightedItemId: null,
      openItem: (bucketId, itemId) =>
        set(
          bucketId === null
            ? { highlightedItemId: itemId }
            : { activeBucketId: bucketId, todayOpen: false, highlightedItemId: itemId }
        ),
      clearHighlight: (itemId) =>
        set((s) => (s.highlightedItemId === itemId ? { highlightedItemId: null } : {})),

      createBucketOpen: false,
      openCreateBucket: () => set({ createBucketOpen: true }),
      closeCreateBucket: () => set({ createBucketOpen: false }),

      refreshTick: 0,
      tickRefresh: () => set((s) => ({ refreshTick: s.refreshTick + 1 })),

      itemsLoaded: 0,
      markItemsLoaded: () => set((s) => ({ itemsLoaded: s.itemsLoaded + 1 })),

      offline: false,
      setOffline: (offline) => set({ offline }),
      syncOutdated: false,
      setSyncOutdated: (syncOutdated) => set({ syncOutdated }),

      freshSession: false,
      endFreshSession: () => set({ freshSession: false }),

      activeBucketId: null,
      setActiveBucketId: (id) => set({ activeBucketId: id, todayOpen: false }),

      newBucketId: null,
      selectNewBucket: (id) => set({ newBucketId: id }),
      clearNewBucket: () => set({ newBucketId: null }),

      todayOpen: true,
      openToday: () => set({ todayOpen: true }),

      focusMode: false,
      setFocusMode: (on) => set({ focusMode: on }),

      addItemRequest: 0,
      requestAddItem: () => set((s) => ({ addItemRequest: s.addItemRequest + 1 })),

      membersRequested: false,
      requestMembers: () => set({ membersRequested: true, todayOpen: false }),
      clearMembersRequest: () => set({ membersRequested: false }),

      settingsRequestedId: null,
      requestBucketSettings: (id) =>
        set({ settingsRequestedId: id, activeBucketId: id, todayOpen: false }),
      clearSettingsRequest: () => set({ settingsRequestedId: null }),

      joinOpen: false,
      setJoinOpen: (open) => set({ joinOpen: open }),
    }),
    {
      name: "heycapy-ui",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({
        activeBucketId: s.activeBucketId,
        todayOpen: s.todayOpen,
        focusMode: s.focusMode,
      }),
      merge: (persisted, current) => ({
        ...current,
        ...(persisted as Partial<UIStore>),
        freshSession: !persisted,
      }),
      skipHydration: true,
    }
  )
);
