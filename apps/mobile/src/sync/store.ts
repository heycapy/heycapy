import type { SyncOutcome } from "@heycapy/core/sync/engine";
import type { NewMutation } from "@heycapy/core/sync/types";
import { createSyncRunner, type SyncStatus } from "./runner";
import { keepSettled, readSnapshot, type Snapshot } from "./snapshot";
import type { PhoneStorage } from "./storage";

export type SyncState = {
  // undefined until the phone's database has been read
  snapshot: Snapshot | undefined;
  // undefined until the first round has ended
  status: SyncStatus | undefined;
};

type SyncStoreOptions = {
  userId: number;
  storage: PhoneStorage;
  round: (stop: AbortSignal) => Promise<SyncOutcome>;
};

export type SyncStore = ReturnType<typeof createSyncStore>;

// One signed-in person's data on this phone: what the screens show and every way to change it
export function createSyncStore({ userId, storage, round }: SyncStoreOptions) {
  const listeners = new Set<() => void>();
  let state: SyncState = { snapshot: undefined, status: undefined };
  let reads = 0;
  let onSignedOut = () => Promise.resolve();

  function set(change: Partial<SyncState>) {
    state = { ...state, ...change };
    listeners.forEach((listener) => listener());
  }

  async function show(ended?: SyncStatus): Promise<void> {
    const turn = ++reads;
    const midRound = ended === undefined && runner.isRunning();
    try {
      const read = await readSnapshot(storage, userId);
      if (ended) set({ status: ended });
      // A read that began later has the newer picture
      if (turn !== reads) return;
      const { snapshot } = state;
      set({ snapshot: midRound && snapshot ? keepSettled(snapshot, read) : read });
    } catch {
      set({ status: "failed" });
    }
  }

  const runner = createSyncRunner({
    round,
    async onRound(status) {
      if (status !== "signedOut") return show(status);
      // Signed out from another device: what was downloaded goes, unsent changes wait for the same
      // person to come back
      await storage.resetRecords().catch(() => undefined);
      await onSignedOut();
    },
  });

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    // Shows what is saved, then syncs while the app is in use
    start(active: boolean, signedOut: () => Promise<void>) {
      onSignedOut = signedOut;
      void show();
      runner.setActive(active);
    },
    setActive: runner.setActive,
    refresh: runner.syncNow,

    // Saves a change on the phone, shows it and sends it when it can. False if it couldn't be saved
    async change(mutation: NewMutation): Promise<boolean> {
      try {
        await storage.enqueue(mutation);
      } catch {
        set({ status: "failed" });
        return false;
      }
      await show();
      void runner.syncNow();
      return true;
    },

    async dismissRefusals(): Promise<void> {
      const ids = state.snapshot?.refusals.map((r) => r.id) ?? [];
      await storage.dismissRejections(ids).catch(() => undefined);
      await show();
    },

    // A database that can't be read has nothing left to save by staying signed in
    countUnsent: () =>
      storage.queue().then(
        (queue) => queue.length,
        () => 0
      ),

    // If the wipe fails the data stays hidden: it is only ever shown to the person it belongs to
    async clear(): Promise<void> {
      await runner.stop();
      await storage.wipe().catch(() => undefined);
    },
  };
}
