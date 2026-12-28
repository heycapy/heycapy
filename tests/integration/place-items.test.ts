import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { and, eq, isNull } from "drizzle-orm";
import { listBucketItems } from "@heycapy/core/items/list";
import { recordKey } from "@heycapy/core/sync/apply";
import { planEnqueue } from "@heycapy/core/sync/queue";
import type { NewMutation, QueueEntry, StoredRecord } from "@heycapy/core/sync/types";
import { ITEM_GONE_ERROR } from "@/constants";
import { db } from "@/lib/db";
import { items } from "@/lib/db/schema";
import { newItemId } from "@/lib/items/item-id";
import { placeItem } from "@/lib/items/place";
import { applyPush } from "@/lib/sync/push";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedMember,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";
import { fetchPage } from "./sync-device";

const T0 = new Date("2026-03-10T12:00:00Z");

beforeEach(() => useSchedulerEnvironment(T0));
afterEach(() => resetSchedulerEnvironment());

const orderIn = (bucketId: number) =>
  db
    .select()
    .from(items)
    .where(and(eq(items.bucketId, bucketId), isNull(items.deletedAt)))
    .orderBy(items.sortOrder, items.createdAt, items.id)
    .all()
    .map((i) => i.id);

async function bucketOf(count: number) {
  const owner = await seedUser();
  const bucketId = await seedBucket(owner);
  for (let i = 0; i < count; i++) await seedItem(owner, bucketId, { deadline: T0 });
  return { owner, bucketId, ids: orderIn(bucketId) };
}

// A phone that is offline: what it downloaded, and the changes it made since
function offline(userId: number, bucketId: number) {
  const records = fetchPage(userId, 0).records.map(
    (record) =>
      ({
        ...record,
        key: recordKey(record.entity, record.id),
        bucketId: record.entity === "item" ? record.data.bucketId : null,
      }) as StoredRecord
  );
  let queue: QueueEntry[] = [];
  let seq = 0;
  return {
    change(mutation: NewMutation) {
      const { put, remove, add } = planEnqueue(queue, mutation);
      queue = queue
        .filter((e) => !remove.includes(e.seq))
        .map((e) => put.find((p) => p.seq === e.seq) ?? e);
      if (add) queue.push({ seq: ++seq, sent: false, mutation: add });
    },
    shows: () =>
      listBucketItems(records, bucketId, "manual", { queue, userId, zone: "UTC", now: T0 }).map(
        (i) => i.id
      ),
    send: () =>
      applyPush(
        db,
        userId,
        crypto.randomUUID(),
        queue.map(({ seq, mutation }) => ({ ...mutation, seq })),
        T0
      ),
  };
}

describe("putting an item in its place", () => {
  it("moves only that one, also where nothing was arranged before", async () => {
    const { owner, bucketId, ids } = await bucketOf(4);
    const [a, b, c, d] = ids;
    expect(placeItem(db, owner, a, c)).toEqual({ ok: true });
    expect(orderIn(bucketId)).toEqual([b, c, a, d]);
    expect(placeItem(db, owner, d, null)).toEqual({ ok: true });
    expect(orderIn(bucketId)).toEqual([d, b, c, a]);
  });

  it("keeps what two people arranged at the same time", async () => {
    const { owner, bucketId, ids } = await bucketOf(5);
    const friend = await seedUser();
    await seedMember(bucketId, friend);
    const [a, b, c, d, e] = ids;
    const [mine, theirs] = [offline(owner, bucketId), offline(friend, bucketId)];
    mine.change({ type: "item.place", id: a, after: b });
    theirs.change({ type: "item.place", id: e, after: null });
    mine.send();
    theirs.send();
    expect(orderIn(bucketId)).toEqual([e, b, a, c, d]);
  });

  it("does nothing when the one before it is gone or in another bucket", async () => {
    const { owner, bucketId, ids } = await bucketOf(3);
    const other = await seedItem(owner, await seedBucket(owner), { deadline: T0 });
    for (const after of [other, newItemId()]) {
      expect(placeItem(db, owner, ids[2], after)).toEqual({ ok: true });
    }
    expect(orderIn(bucketId)).toEqual(ids);
  });

  it("refuses an item that is gone or someone else's", async () => {
    const { bucketId, ids } = await bucketOf(2);
    const refused = { ok: false, error: ITEM_GONE_ERROR };
    expect(placeItem(db, await seedUser(), ids[0], ids[1])).toEqual(refused);
    db.update(items).set({ deletedAt: T0 }).where(eq(items.id, ids[0])).run();
    expect(placeItem(db, await seedUser(), ids[0], null)).toEqual(refused);
    expect(orderIn(bucketId)).toEqual([ids[1]]);
  });

  it("ends up as the phone showed it, whatever was done while offline", async () => {
    let roll = 7;
    const upTo = (n: number) => (roll = (roll * 48271) % 2147483647) % n;
    for (let round = 0; round < 25; round++) {
      const { owner, bucketId } = await bucketOf(5);
      const phone = offline(owner, bucketId);
      for (let step = 0; step < 14; step++) {
        const shown = phone.shows();
        const id = shown[upTo(shown.length)];
        const kind = upTo(10);
        if (kind === 0 && shown.length > 2) phone.change({ type: "item.delete", id });
        else if (kind === 1) {
          const made = newItemId();
          phone.change({ type: "item.create", id: made, bucketId, title: "new", deadline: null });
        } else if (kind === 2) phone.change({ type: "item.patch", id, patch: { title: "x" } });
        else {
          const after = upTo(4) === 0 ? null : shown[upTo(shown.length)];
          phone.change({ type: "item.place", id, after });
        }
      }
      const shown = phone.shows();
      expect(phone.send().map((r) => r.result)).not.toContain("rejected");
      expect(orderIn(bucketId), `round ${round}`).toEqual(shown);
    }
  });
});
