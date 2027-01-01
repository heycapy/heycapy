import { beforeEach, describe, expect, it } from "vitest";
import type { SyncStorage } from "@heycapy/core/sync/ports";
import type { NewMutation } from "@heycapy/core/sync/types";
import type { PullPage, PullRecord } from "@heycapy/core/sync/wire";

const A = "00000000-0000-7000-8000-00000000000a";
const B = "00000000-0000-7000-8000-00000000000b";
const USER = 9;

const bucket: PullRecord = {
  entity: "bucket",
  id: 1,
  rev: 1,
  data: { id: 1, name: "home" } as Extract<PullRecord, { entity: "bucket" }>["data"],
};
const item = (title: string): PullRecord => ({
  entity: "item",
  id: A,
  rev: 2,
  data: { id: A, bucketId: 1, title } as Extract<PullRecord, { entity: "item" }>["data"],
});
const page = (cursor: number, records: PullRecord[]): PullPage => ({
  reset: false,
  cursor,
  more: false,
  records,
  tombstones: [],
});
const create = (id: string): NewMutation => ({
  type: "item.create",
  id,
  bucketId: 1,
  title: id,
  deadline: null,
});

// What every backing of the sync storage port must do, run against each one. `open` gives a fresh,
// empty device each time
export function describeSyncStorage(name: string, open: () => SyncStorage | Promise<SyncStorage>) {
  describe(`sync storage: ${name}`, () => {
    let storage: SyncStorage;
    beforeEach(async () => {
      storage = await open();
    });

    describe("the queue", () => {
      it("never hands out a seq again, even after its entry is gone", async () => {
        await storage.enqueue(create(A));
        const [first] = await storage.queue();
        await storage.settle([first.seq], []);
        await storage.enqueue(create(B));
        const [second] = await storage.queue();
        expect(second.seq).toBeGreaterThan(first.seq);
      });

      it("keeps entries in the order they were made", async () => {
        await storage.enqueue(create(A));
        await storage.enqueue(create(B));
        const seqs = (await storage.queue()).map((e) => e.seq);
        expect(seqs).toEqual([...seqs].sort((x, y) => x - y));
        expect((await storage.queue()).map((e) => e.mutation.id)).toEqual([A, B]);
      });

      it("folds an edit into an unsent create, but not into one that was sent", async () => {
        const patch = (title: string): NewMutation => ({
          type: "item.patch",
          id: A,
          patch: { title },
        });
        await storage.enqueue(create(A));
        await storage.enqueue(patch("later"));
        expect(await storage.queue()).toHaveLength(1);

        const [entry] = await storage.queue();
        await storage.markSent([entry.seq]);
        await storage.enqueue(patch("after"));
        expect((await storage.queue()).map((e) => [e.sent, e.mutation.type])).toEqual([
          [true, "item.create"],
          [false, "item.patch"],
        ]);
      });

      it("keeps the sent flag once saved", async () => {
        await storage.enqueue(create(A));
        const [entry] = await storage.queue();
        await storage.markSent([entry.seq]);
        expect((await storage.queue()).map((e) => e.sent)).toEqual([true]);
      });

      it("says which entries had never been sent before", async () => {
        await storage.enqueue(create(A));
        const [first] = await storage.queue();
        expect(await storage.markSent([first.seq])).toEqual([first.seq]);
        await storage.enqueue(create(B));
        const [, second] = await storage.queue();
        expect(await storage.markSent([first.seq, second.seq])).toEqual([second.seq]);
        expect(await storage.markSent([first.seq, second.seq])).toEqual([]);
      });

      it("settles only the entries it is given", async () => {
        await storage.enqueue(create(A));
        await storage.enqueue(create(B));
        const [first] = await storage.queue();
        await storage.settle([first.seq], []);
        expect((await storage.queue()).map((e) => e.mutation.id)).toEqual([B]);
      });

      it("takes back a delete that has not been sent, and only that", async () => {
        const remove: NewMutation = { type: "item.delete", id: A };
        await storage.enqueue(remove);
        expect(await storage.cancelUnsentDelete(A)).toBe(true);
        expect(await storage.queue()).toEqual([]);

        await storage.enqueue(remove);
        const [entry] = await storage.queue();
        await storage.markSent([entry.seq]);
        expect(await storage.cancelUnsentDelete(A)).toBe(false);
        expect(await storage.queue()).toHaveLength(1);
      });
    });

    describe("a pulled page", () => {
      it("saves the rows with the cursor, schema and owner together", async () => {
        await storage.applyPage(page(4, [bucket, item("a")]), USER, 2);
        expect((await storage.records()).map((r) => r.key).sort()).toEqual([
          "bucket:1",
          `item:${A}`,
        ]);
        expect(await storage.cursor()).toBe(4);
        expect(await storage.schema()).toBe(2);
        expect(await storage.owner()).toBe(USER);
      });

      it("takes the entries it settles out of the queue, and no others", async () => {
        await storage.enqueue(create(A));
        await storage.enqueue(create(B));
        const [first] = await storage.queue();
        await storage.applyPage(page(4, [bucket, item("a")]), USER, 1, [first.seq]);
        expect((await storage.queue()).map((e) => e.mutation.id)).toEqual([B]);
        expect(await storage.records()).toHaveLength(2);
      });

      it("starts from cursor 0 with no schema and no owner", async () => {
        expect(await storage.cursor()).toBe(0);
        expect(await storage.schema()).toBeUndefined();
        expect(await storage.owner()).toBeUndefined();
      });

      it("takes the same page twice without changing anything", async () => {
        await storage.applyPage(page(4, [bucket, item("a")]), USER, 1);
        const once = await storage.records();
        await storage.applyPage(page(4, [bucket, item("a")]), USER, 1);
        expect(await storage.records()).toEqual(once);
        expect(await storage.cursor()).toBe(4);
      });
    });

    describe("a reset", () => {
      it("clears the rows and the cursor and keeps the queue", async () => {
        await storage.applyPage(page(4, [bucket]), USER, 1);
        await storage.enqueue(create(A));
        await storage.resetRecords();
        expect(await storage.records()).toEqual([]);
        expect(await storage.cursor()).toBe(0);
        expect(await storage.queue()).toHaveLength(1);
      });

      it("keeps the schema it is given", async () => {
        await storage.applyPage(page(4, [bucket]), USER, 1);
        await storage.resetRecords(3);
        expect(await storage.schema()).toBe(3);
      });
    });

    describe("another person signing in", () => {
      it("clears the rows, the cursor, the owner and the queue", async () => {
        await storage.applyPage(page(4, [bucket]), USER, 1);
        await storage.enqueue(create(A));
        await storage.wipe();
        expect(await storage.records()).toEqual([]);
        expect(await storage.cursor()).toBe(0);
        expect(await storage.owner()).toBeUndefined();
        expect(await storage.queue()).toEqual([]);
      });
    });

    describe("the device id", () => {
      it("is the same every time it is asked", async () => {
        const id = await storage.deviceId();
        expect(id).not.toBe("");
        expect(await storage.deviceId()).toBe(id);
      });

      it("is renewed for entries still queued, which stay as they were", async () => {
        await storage.enqueue(create(A));
        const [entry] = await storage.queue();
        await storage.markSent([entry.seq]);
        const id = await storage.deviceId();
        await storage.renewDevice([entry.seq]);
        expect(await storage.deviceId()).not.toBe(id);
        expect(await storage.queue()).toEqual([{ ...entry, sent: true }]);
      });

      it("is not renewed for entries that have left the queue", async () => {
        await storage.enqueue(create(A));
        const [entry] = await storage.queue();
        const id = await storage.deviceId();
        await storage.settle([entry.seq], []);
        await storage.renewDevice([entry.seq]);
        expect(await storage.deviceId()).toBe(id);
      });

      it("survives a reset", async () => {
        const id = await storage.deviceId();
        await storage.resetRecords();
        expect(await storage.deviceId()).toBe(id);
      });
    });
  });
}
