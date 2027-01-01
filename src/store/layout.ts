import { create } from "zustand";
import type { BucketPage } from "@/components/buckets/settings/constants";
import type { TweaksPage } from "@/components/layout/settings-constants";

export type ChatState = "closed" | "open" | "minimized" | "fullscreen";

export type SidePanel = "tweaks" | "bucket-settings" | "item";

type LayoutStore = {
  chatState: ChatState;
  setChatState: (update: ChatState | ((current: ChatState) => ChatState)) => void;

  sidePanel: SidePanel | null;
  closeSidePanel: (panel: SidePanel) => void;
  // Closes whatever is open there, or asks first when it has unsaved changes
  leaveSidePanel: () => boolean;
  // null for the list of pages
  tweaksPage: TweaksPage | null;
  openTweaks: (page: TweaksPage | null) => void;
  bucketSettings: { bucketId: number; page: BucketPage | null } | null;
  openBucketSettings: (bucketId: number, page: BucketPage | null) => void;
  // False when the item already open there can't be left yet
  openItemPanel: () => boolean;
  leaveGuard: (() => boolean) | null;
  setLeaveGuard: (guard: (() => boolean) | null) => void;

  bottomBarShown: boolean;
  setBottomBarShown: (shown: boolean) => void;

  // rows open for editing or adding, so the footer's add button can step aside
  openEditors: number;
  editorOpened: () => void;
  editorClosed: () => void;

  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  // the buckets in tab order, as the tab strip shows them; not in the ui store, whose persist
  // middleware would write its defaults over the saved view when this is set before rehydrating
  bucketOrder: number[];
  setBucketOrder: (order: number[]) => void;

  prefixActive: boolean;
  setPrefixActive: (active: boolean) => void;

  // bumped by the mic key; the open chat's input bar starts or stops recording on each bump
  micRequest: number;
  requestMic: () => void;

  // tweaks is recording or testing a key: the shortcuts stand down so that key reaches it
  keyCapture: boolean;
  setKeyCapture: (capturing: boolean) => void;

  cheatSheetOpen: boolean;
  setCheatSheetOpen: (open: boolean) => void;
};

export const useLayoutStore = create<LayoutStore>()((set, get) => {
  const mayLeave = () => get().sidePanel === null || (get().leaveGuard?.() ?? true);

  return {
    chatState: "closed",
    setChatState: (update) => {
      const next = typeof update === "function" ? update(get().chatState) : update;
      if (next === "closed") return set({ chatState: next });
      if (!mayLeave()) return;
      set({ chatState: next, sidePanel: null });
    },

    sidePanel: null,
    closeSidePanel: (panel) => {
      if (get().sidePanel === panel) set({ sidePanel: null });
    },
    leaveSidePanel: () => {
      if (!mayLeave()) return false;
      set({ sidePanel: null });
      return true;
    },
    tweaksPage: null,
    openTweaks: (page) => {
      if (get().sidePanel !== "tweaks" && !mayLeave()) return;
      set({ sidePanel: "tweaks", tweaksPage: page, chatState: "closed" });
    },
    bucketSettings: null,
    openBucketSettings: (bucketId, page) => {
      if (get().sidePanel !== "bucket-settings" && !mayLeave()) return;
      set({
        sidePanel: "bucket-settings",
        bucketSettings: { bucketId, page },
        chatState: "closed",
      });
    },
    openItemPanel: () => {
      if (!mayLeave()) return false;
      set({ sidePanel: "item", chatState: "closed" });
      return true;
    },
    leaveGuard: null,
    setLeaveGuard: (guard) => set({ leaveGuard: guard }),

    bottomBarShown: false,
    setBottomBarShown: (shown) => set({ bottomBarShown: shown }),

    openEditors: 0,
    editorOpened: () => set((s) => ({ openEditors: s.openEditors + 1 })),
    editorClosed: () => set((s) => ({ openEditors: Math.max(0, s.openEditors - 1) })),

    searchOpen: false,
    setSearchOpen: (open) => set({ searchOpen: open }),

    bucketOrder: [],
    setBucketOrder: (order) => set({ bucketOrder: order }),

    prefixActive: false,
    setPrefixActive: (active) => set({ prefixActive: active }),

    micRequest: 0,
    requestMic: () => set((s) => ({ micRequest: s.micRequest + 1 })),

    keyCapture: false,
    setKeyCapture: (capturing) => set({ keyCapture: capturing }),

    cheatSheetOpen: false,
    setCheatSheetOpen: (open) => set({ cheatSheetOpen: open }),
  };
});
