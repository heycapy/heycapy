import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SyncOutcome } from "@heycapy/core/sync/engine";
import { SYNC_EVERY_MS, SYNC_RETRY_MS } from "@/sync/constants";
import { createSyncRunner, type SyncStatus } from "@/sync/runner";

type Answer = SyncOutcome["status"] | "throws";

function setup(answers: Answer[] = []) {
  const seen: SyncStatus[] = [];
  const round = vi.fn(async (_stop: AbortSignal): Promise<SyncOutcome> => {
    const answer = answers.shift() ?? "ok";
    if (answer === "throws") throw new Error("disk full");
    return { status: answer, rejected: [] };
  });
  const runner = createSyncRunner({
    round,
    onRound: async (status) => void seen.push(status),
  });
  return { runner, round, seen };
}

describe("the sync loop", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("syncs when the app opens and then every so often, until it is put away", async () => {
    const { runner, round } = setup();
    runner.setActive(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(round).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(SYNC_EVERY_MS);
    expect(round).toHaveBeenCalledTimes(2);

    runner.setActive(false);
    await vi.advanceTimersByTimeAsync(SYNC_EVERY_MS * 5);
    expect(round).toHaveBeenCalledTimes(2);
    runner.setActive(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(round).toHaveBeenCalledTimes(3);
  });

  it("waits longer after each failure, never past the usual time, and starts over after a success", async () => {
    const { runner, round } = setup([...Array<Answer>(8).fill("retry"), "ok", "throws"]);
    runner.setActive(true);
    await vi.advanceTimersByTimeAsync(0);
    for (const wait of [1, 2, 4, 8, 15, 15, 15, 15].map((n) => n * SYNC_RETRY_MS)) {
      const before = round.mock.calls.length;
      await vi.advanceTimersByTimeAsync(wait - 1);
      expect(round).toHaveBeenCalledTimes(before);
      await vi.advanceTimersByTimeAsync(1);
      expect(round).toHaveBeenCalledTimes(before + 1);
    }
    await vi.advanceTimersByTimeAsync(SYNC_EVERY_MS);
    expect(round).toHaveBeenCalledTimes(10);
    await vi.advanceTimersByTimeAsync(SYNC_RETRY_MS);
    expect(round).toHaveBeenCalledTimes(11);
  });

  it("says so when the phone's own database fails", async () => {
    const { runner, seen } = setup(["throws"]);
    await runner.syncNow();
    expect(seen).toEqual(["failed"]);
  });

  it.each(["signedOut", "upgrade"] as const)(
    "does not try again on its own after %s",
    async (s) => {
      const { runner, round } = setup([s]);
      runner.setActive(true);
      await vi.advanceTimersByTimeAsync(SYNC_EVERY_MS * 5);
      expect(round).toHaveBeenCalledTimes(1);
    }
  );

  it("runs one round at a time, and asking during one gets a round that starts later", async () => {
    let going = 0;
    let most = 0;
    let started = 0;
    const runner = createSyncRunner({
      round: async () => {
        started += 1;
        going += 1;
        most = Math.max(most, going);
        await new Promise((resolve) => setTimeout(resolve, 100));
        going -= 1;
        return { status: "ok", rejected: [] };
      },
      onRound: async () => {},
    });
    const first = runner.syncNow();
    const later = Promise.all([runner.syncNow(), runner.syncNow()]);
    await vi.advanceTimersByTimeAsync(100);
    await first;
    expect(started).toBe(2);
    await vi.advanceTimersByTimeAsync(100);
    await later;
    expect([started, most]).toEqual([2, 1]);
  });

  it("stopping waits for the round to end, says nothing more and never runs again", async () => {
    const seen: SyncStatus[] = [];
    let ended = false;
    const runner = createSyncRunner({
      round: async (stop) => {
        await new Promise((resolve) => stop.addEventListener("abort", resolve));
        await new Promise((resolve) => setTimeout(resolve, 50));
        ended = true;
        return { status: "ok", rejected: [] };
      },
      onRound: async (status) => void seen.push(status),
    });
    runner.setActive(true);
    const stopped = runner.stop().then(() => expect(ended).toBe(true));
    await vi.advanceTimersByTimeAsync(50);
    await stopped;
    await runner.syncNow();
    await vi.advanceTimersByTimeAsync(SYNC_EVERY_MS * 3);
    expect(seen).toEqual([]);
  });
});
