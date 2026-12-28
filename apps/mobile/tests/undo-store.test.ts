import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { SyncedItem } from "@heycapy/core/items/list";
import type { NewMutation, StoredRecord } from "@heycapy/core/sync/types";
import { UNDO_MS } from "@/buckets/constants";
import { itemsOf, withChange } from "@/buckets/items";
import { createUndoStore } from "@/buckets/undo-store";
import type { Snapshot } from "@/sync/snapshot";

const item = (id: string, status = "active") => ({ id, title: id, status }) as SyncedItem;

function setup(saves = true) {
  const sent: NewMutation[] = [];
  const failed = vi.fn();
  const store = createUndoStore(async (mutation) => {
    sent.push(mutation);
    return saves;
  }, failed);
  return { store, sent, failed };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("deleting an item", () => {
  it("is sent once the time to undo is over", async () => {
    const { store, sent } = setup();
    await store.remove(item("a"));
    await vi.advanceTimersByTimeAsync(UNDO_MS - 1);
    expect(sent).toEqual([]);
    expect(store.getNotice()).toMatchObject({ kind: "deleted", item: { id: "a" } });
    await vi.advanceTimersByTimeAsync(1);
    expect(sent).toEqual([{ type: "item.delete", id: "a" }]);
    expect(store.getNotice()).toBeNull();
  });

  it("sends nothing when undone", async () => {
    const { store, sent } = setup();
    await store.remove(item("a"));
    await store.undo();
    await vi.advanceTimersByTimeAsync(UNDO_MS * 2);
    expect(sent).toEqual([]);
    expect(store.getNotice()).toBeNull();
  });

  it("sends the one before it straight away", async () => {
    const { store, sent } = setup();
    await store.remove(item("a"));
    await store.remove(item("b"));
    expect(sent).toEqual([{ type: "item.delete", id: "a" }]);
    await store.done(item("c"));
    expect(sent.at(-1)).toEqual({ type: "item.delete", id: "b" });
    expect(store.getNotice()).toMatchObject({ kind: "done", item: { id: "c" } });
  });

  it("is sent once when the app closes as the time runs out, and can't be undone then", async () => {
    let finish = () => {};
    const sent: NewMutation[] = [];
    const store = createUndoStore((mutation) => {
      sent.push(mutation);
      return new Promise((resolve) => (finish = () => resolve(true)));
    }, vi.fn());
    await store.remove(item("a"));
    void store.settle();
    void store.settle();
    await store.undo();
    await vi.advanceTimersByTimeAsync(UNDO_MS);
    expect(sent).toHaveLength(1);
    expect(store.getNotice()).not.toBeNull();
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.getNotice()).toBeNull();
  });

  it("says so when it can't be kept", async () => {
    const { store, failed } = setup(false);
    await store.remove(item("a"));
    await store.settle();
    expect(failed).toHaveBeenCalledOnce();
    expect(store.getNotice()).toBeNull();
  });
});

it("undoes a tick with the status it had", async () => {
  const { store, sent } = setup();
  await store.done(item("a", "waiting"));
  await store.undo();
  expect(sent).toEqual([{ type: "item.patch", id: "a", patch: { status: "waiting" } }]);
});

describe("undoing a moved reminder", () => {
  const NOW = new Date("2026-12-27T06:30:00.000Z");
  const undo = async (before: Partial<SyncedItem>) => {
    vi.setSystemTime(NOW);
    const { store, sent } = setup();
    await store.reminderMoved({ ...item("a"), deadline: NOW, remindNotBefore: null, ...before });
    await store.undo();
    return sent;
  };

  it("takes it back, or puts back the one that was waiting", async () => {
    expect(await undo({})).toEqual([{ type: "item.remind", id: "a", at: null }]);
    expect(await undo({ remindNotBefore: new Date(NOW.getTime() - 1) })).toEqual([
      { type: "item.remind", id: "a", at: null },
    ]);
    const waiting = new Date("2026-12-28T06:30:00.000Z");
    expect(await undo({ remindNotBefore: waiting })).toEqual([
      { type: "item.remind", id: "a", at: waiting.toISOString() },
    ]);
  });

  it("takes the date off again when there was none", async () => {
    expect(await undo({ deadline: null })).toEqual([
      { type: "item.patch", id: "a", patch: { deadline: null } },
    ]);
  });
});

describe("moving to tomorrow", () => {
  const move: NewMutation = {
    type: "item.move",
    id: "a",
    deadline: "2026-12-28",
    clock: "Asia/Kolkata",
  };

  it("is sent once the time to undo is over, and never when undone", async () => {
    const { store, sent } = setup();
    await store.movedToTomorrow(item("a"), move);
    expect(store.getNotice()).toMatchObject({ kind: "moved to tomorrow", held: move });
    await store.undo();
    await vi.advanceTimersByTimeAsync(UNDO_MS);
    expect(sent).toEqual([]);

    await store.movedToTomorrow(item("a"), move);
    await vi.advanceTimersByTimeAsync(UNDO_MS);
    expect(sent).toEqual([move]);
  });

  it("is sent before anything else changes that item, not another one", async () => {
    const { store, sent } = setup();
    await store.movedToTomorrow(item("a"), move);
    await store.settleItem("b");
    expect(sent).toEqual([]);
    await store.settleItem("a");
    expect(sent).toEqual([move]);
  });
});

it("leaves an item being deleted out of the lists", () => {
  const record = (id: string) =>
    ({
      entity: "item",
      id,
      data: { ...item(id), bucketId: 1, deletedAt: null, deadline: null, assigneeIds: [] },
    }) as unknown as StoredRecord;
  const snapshot = {
    records: [record("a"), record("b")],
    queue: [],
    readAt: new Date(),
  } as unknown as Snapshot;
  const bucket = { id: 1, itemsRules: "{}" } as SyncedBucket;
  expect(
    itemsOf(withChange(snapshot, { type: "item.delete", id: "a" }), bucket, 1).map(({ id }) => id)
  ).toEqual(["b"]);
});
