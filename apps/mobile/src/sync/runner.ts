import type { SyncOutcome } from "@heycapy/core/sync/engine";
import { SYNC_EVERY_MS, SYNC_RETRY_MS } from "./constants";

// "failed": the phone's own database could not be read or written
export type SyncStatus = SyncOutcome["status"] | "failed";

type RunnerOptions = {
  round: (stop: AbortSignal) => Promise<SyncOutcome>;
  onRound: (status: SyncStatus) => Promise<void>;
};

export type SyncRunner = ReturnType<typeof createSyncRunner>;

// Runs one round at a time while the app is open: on demand, and again after a wait
export function createSyncRunner({ round, onRound }: RunnerOptions) {
  const abort = new AbortController();
  let active = false;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;
  let next: Promise<void> | null = null;

  async function run(): Promise<void> {
    let status: SyncStatus;
    try {
      status = (await round(abort.signal)).status;
    } catch {
      status = "failed";
    }
    if (abort.signal.aborted) return;
    failures = status === "retry" || status === "failed" ? failures + 1 : 0;
    await onRound(status);
    // Trying again can't help until the app is updated or the person signs in
    if (status !== "upgrade" && status !== "signedOut") schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (!active || abort.signal.aborted) return;
    const wait =
      failures === 0 ? SYNC_EVERY_MS : Math.min(SYNC_RETRY_MS * 2 ** (failures - 1), SYNC_EVERY_MS);
    timer = setTimeout(() => void syncNow(), wait);
  }

  // Resolves after a round that started after the call, so it holds whatever changed before it
  function syncNow(): Promise<void> {
    if (abort.signal.aborted) return Promise.resolve();
    if (running) {
      next ??= running.then(() => {
        next = null;
        return syncNow();
      });
      return next;
    }
    clearTimeout(timer);
    running = run().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    syncNow,
    isRunning: () => running !== null,
    setActive(value: boolean) {
      if (active === value) return;
      active = value;
      if (active) void syncNow();
      else clearTimeout(timer);
    },
    // Nothing is written to the database once this resolves
    async stop() {
      abort.abort();
      clearTimeout(timer);
      await running;
    },
  };
}
