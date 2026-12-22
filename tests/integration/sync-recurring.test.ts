import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { items } from "@/lib/db/schema";

import { newItemId } from "@/lib/items/item-id";
import type { NewMutation, QueueEntry } from "@heycapy/core/sync/types";

import { applyPush } from "@/lib/sync/push";
import { Device, visible } from "./sync-device";
import {
  resetSchedulerEnvironment,
  seedBucket,
  seedMember,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";
import { ITEM_STATUS } from "@heycapy/core/items/constants";
import { planEnqueue } from "@heycapy/core/sync/queue";

const T0 = new Date("2026-03-10T12:00:00Z");
const WEEKLY = { enabled: true, frequency: "weekly", interval: 1, endDate: null } as const;

beforeEach(() => useSchedulerEnvironment(T0));
afterEach(() => resetSchedulerEnvironment());

async function setup() {
  const owner = await seedUser();
  const friend = await seedUser();
  const bucketId = await seedBucket(owner);
  await seedMember(bucketId, friend);
  return { owner, friend, bucketId };
}

const createWeekly = (id: string, bucketId: number, extra = {}) =>
  ({
    type: "item.create",
    id,
    bucketId,
    title: "water plants",
    deadline: "2026-03-12T09:00:00.000Z",
    recurring: WEEKLY,
    ...extra,
  }) as const;

const complete = (id: string) =>
  ({ type: "item.patch", id, patch: { status: ITEM_STATUS.completed } }) as const;

const openOccurrences = (bucketId: number) =>
  db
    .select()
    .from(items)
    .where(eq(items.bucketId, bucketId))
    .all()
    .filter((i) => i.status === ITEM_STATUS.active && i.deletedAt === null);

function send(userId: number, deviceId: string, seq: number, mutation: NewMutation) {
  const [result] = applyPush(db, userId, deviceId, [{ ...mutation, seq }], T0);
  return result;
}

// What a device does with its queue before sending: edits to one item merge
function queued(...mutations: NewMutation[]): QueueEntry[] {
  let entries: QueueEntry[] = [];
  let seq = 0;
  for (const mutation of mutations) {
    const plan = planEnqueue(entries, mutation);
    entries = entries.filter((e) => !plan.remove.includes(e.seq));
    for (const put of plan.put) entries = entries.map((e) => (e.seq === put.seq ? put : e));
    if (plan.add) entries.push({ seq: ++seq, sent: false, mutation: plan.add });
  }
  return entries;
}

describe("a repeating item over sync", () => {
  it("makes one next occurrence when two devices complete the same one", async () => {
    const { owner, friend, bucketId } = await setup();
    const id = newItemId();
    send(owner, "device-a", 1, createWeekly(id, bucketId));

    expect(send(owner, "device-a", 2, complete(id)).result).toBe("applied");
    expect(send(friend, "device-b", 1, complete(id)).result).toBe("applied");

    expect(openOccurrences(bucketId)).toHaveLength(1);
  });

  it("makes one next occurrence when a device completes, reopens and completes again", async () => {
    const { owner, bucketId } = await setup();
    const id = newItemId();
    send(owner, "device-a", 1, createWeekly(id, bucketId));

    send(owner, "device-a", 2, complete(id));
    send(owner, "device-a", 3, {
      type: "item.patch",
      id,
      patch: { status: ITEM_STATUS.active },
    });
    send(owner, "device-a", 4, complete(id));

    expect(openOccurrences(bucketId)).toHaveLength(1);
  });

  it("makes the same next occurrence whether the create and the tick are sent apart or merged", async () => {
    const { owner, bucketId } = await setup();
    const apart = newItemId();
    send(owner, "device-a", 1, createWeekly(apart, bucketId));
    send(owner, "device-a", 2, complete(apart));
    const afterApart = openOccurrences(bucketId);
    expect(afterApart).toHaveLength(1);

    const merged = newItemId();
    const [entry] = queued(createWeekly(merged, bucketId), complete(merged));
    expect(queued(createWeekly(merged, bucketId), complete(merged))).toHaveLength(1);
    send(owner, "device-b", 1, entry.mutation);

    expect(openOccurrences(bucketId)).toHaveLength(2);
    expect(db.select().from(items).where(eq(items.id, merged)).get()?.status).toBe(
      ITEM_STATUS.completed
    );
  });

  it("brings the next occurrence and its reminders to every device", async () => {
    const { owner, friend, bucketId } = await setup();
    const id = newItemId();
    send(owner, "device-a", 1, createWeekly(id, bucketId));
    const ownerPhone = new Device(owner);
    const friendPhone = new Device(friend);
    ownerPhone.sync();
    friendPhone.sync();

    send(friend, "device-b", 1, complete(id));
    ownerPhone.sync(2);
    friendPhone.sync(2);

    expect(ownerPhone.keys()).toEqual(visible(owner));
    expect(friendPhone.keys()).toEqual(visible(friend));
    const next = openOccurrences(bucketId)[0];
    expect(next.id).not.toBe(id);
    expect(ownerPhone.rows.has(`item:${next.id}`)).toBe(true);
    expect(db.select().from(items).where(eq(items.bucketId, bucketId)).all()).toHaveLength(2);
  });
});
