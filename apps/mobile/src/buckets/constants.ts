import type { SyncStatus } from "@/sync/runner";

export const GETTING_BUCKETS = "getting your buckets";
export const NO_BUCKETS = "no buckets yet · make your first one in the web app";
export const NO_ITEMS = "no items yet";
export const ALL_DONE = "nothing open here";

export const FIRST_SYNC_NOTICES: Partial<Record<SyncStatus, string>> = {
  retry: "can't reach heycapy · check your connection",
  upgrade: "update the app to see your buckets",
  failed: "this phone can't save your buckets · check that it has free space",
};

export const UNDO_TICK_MS = 5_000;
