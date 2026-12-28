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
  const bringBack = vi.fn(async () => {});
  const store = createUndoStore(
    async (mutation) => {
      sent.push(mutation);
      return saves;
    },
    failed,
    bringBack
  );
  return { store, sent, failed, bringBack };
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
    const store = createUndoStore(
      (mutation) => {
        sent.push(mutation);
        return new Promise((resolve) => (finish = () => resolve(true)));
      },
      vi.fn(),
      vi.fn()
    );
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

describe("moving an item", () => {
  const move: NewMutation = {
    type: "item.move",
    id: "a",
    deadline: "2026-12-28",
    clock: "Asia/Kolkata",
  };

  it("is sent once the time to undo is over, and never when undone", async () => {
    const { store, sent } = setup();
    await store.moved(item("a"), move, "tomorrow");
    expect(store.getNotice()).toMatchObject({ kind: "moved", held: move, to: "tomorrow" });
    await store.undo();
    await vi.advanceTimersByTimeAsync(UNDO_MS);
    expect(sent).toEqual([]);

    await store.moved(item("a"), move, "tomorrow");
    await vi.advanceTimersByTimeAsync(UNDO_MS);
    expect(sent).toEqual([move]);
  });

  it("is sent before anything else changes that item, not another one", async () => {
    const { store, sent } = setup();
    await store.moved(item("a"), move, "tomorrow");
    await store.settleItem("b");
    expect(sent).toEqual([]);
    await store.settleItem("a");
    expect(sent).toEqual([move]);
  });
});

describe("a bucket that was put away", () => {
  const garden = { id: 7, name: "garden" };

  it("is brought back when undone, and only then", async () => {
    const { store, sent, bringBack } = setup();
    await store.bucketGone(garden, "archived");
    expect(store.getNotice()).toEqual({ kind: "bucket", how: "archived", bucket: garden });
    await store.settleItem("a");
    await store.undo();
    expect(bringBack.mock.calls).toEqual([[7]]);
    expect(store.getNotice()).toBeNull();

    await store.bucketGone(garden, "deleted");
    await vi.advanceTimersByTimeAsync(UNDO_MS);
    expect(store.getNotice()).toBeNull();
    await store.undo();
    expect(bringBack).toHaveBeenCalledOnce();
    expect(sent).toEqual([]);
  });

  it("sends the item change that was still held", async () => {
    const { store, sent } = setup();
    await store.remove(item("a"));
    await store.bucketGone(garden, "deleted");
    expect(sent).toEqual([{ type: "item.delete", id: "a" }]);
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
