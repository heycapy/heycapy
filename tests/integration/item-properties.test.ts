import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { items } from "@/lib/db/schema";
import { addItem } from "@/lib/items/add";
import { newItemId } from "@/lib/items/item-id";
import { updateItem } from "@/lib/items/update";
import { applyPush } from "@/lib/sync/push";
import {
  HOUR,
  resetSchedulerEnvironment,
  seedBucket,
  seedItem,
  seedUser,
  useSchedulerEnvironment,
} from "./helpers";

const T0 = new Date("2026-03-10T12:00:00Z");

beforeEach(() => useSchedulerEnvironment(T0));
afterEach(() => resetSchedulerEnvironment());

const FIELDS = {
  fields: [
    { key: "price", label: "Price", type: "number", validation: { required: true, min: 0 } },
    { key: "note", label: "Note", type: "text" },
  ],
};

const itemOf = (id: string) => db.select().from(items).where(eq(items.id, id)).get();
const itemsIn = (bucketId: number) =>
  db.select().from(items).where(eq(items.bucketId, bucketId)).all();

async function setup(fieldSchema: Record<string, unknown> | null = FIELDS) {
  const owner = await seedUser();
  const bucketId = await seedBucket(owner, undefined, fieldSchema ?? undefined);
  return { owner, bucketId };
}

describe("item properties against the bucket's fields", () => {
  it("refuses an add that leaves a required field out, and saves nothing", async () => {
    const { owner, bucketId } = await setup();

    for (const properties of [undefined, null, {}, { price: null }, { note: "hi" }]) {
      const result = addItem(
        db,
        owner,
        { bucketId, title: "rent", deadline: null, properties },
        T0
      );
      expect(result).toEqual({ ok: false, error: "Price is required" });
    }
    expect(itemsIn(bucketId)).toEqual([]);
  });

  it("refuses an add with a value of the wrong type or out of range", async () => {
    const { owner, bucketId } = await setup();

    for (const price of ["12", -1]) {
      const result = addItem(
        db,
        owner,
        { bucketId, title: "rent", deadline: null, properties: { price } },
        T0
      );
      expect(result.ok).toBe(false);
    }
    expect(itemsIn(bucketId)).toEqual([]);
  });

  it("saves an add that has every required field", async () => {
    const { owner, bucketId } = await setup();

    const result = addItem(
      db,
      owner,
      { bucketId, title: "rent", deadline: null, properties: { price: 499, note: null } },
      T0
    );

    expect(result.ok).toBe(true);
    expect(itemsIn(bucketId)[0].properties).toBe(JSON.stringify({ price: 499, note: null }));
  });

  it("keeps any values in a bucket without fields", async () => {
    const { owner, bucketId } = await setup(null);

    const result = addItem(
      db,
      owner,
      { bucketId, title: "rent", deadline: null, properties: { anything: 1 } },
      T0
    );

    expect(result.ok).toBe(true);
  });

  it("keeps a value left from a field that was removed", async () => {
    const { owner, bucketId } = await setup();

    addItem(
      db,
      owner,
      { bucketId, title: "rent", deadline: null, properties: { price: 5, old: "kept" } },
      T0
    );

    expect(itemsIn(bucketId)[0].properties).toBe(JSON.stringify({ price: 5, old: "kept" }));
  });

  it("refuses a patch that clears a required field or sets a bad value", async () => {
    const { owner, bucketId } = await setup();
    const added = addItem(
      db,
      owner,
      { bucketId, title: "rent", deadline: null, properties: { price: 5 } },
      T0
    );
    if (!added.ok) throw new Error(added.error);

    for (const properties of [null, {}, { price: null }, { price: "x" }]) {
      expect(updateItem(db, owner, added.id, { properties }, T0).ok).toBe(false);
    }
    expect(itemOf(added.id)?.properties).toBe(JSON.stringify({ price: 5 }));

    expect(updateItem(db, owner, added.id, { properties: { price: 7 } }, T0)).toEqual({ ok: true });
    expect(itemOf(added.id)?.properties).toBe(JSON.stringify({ price: 7 }));
  });

  it("lets a patch that leaves properties alone through, even for an item from before the field was required", async () => {
    const { owner, bucketId } = await setup();
    const id = await seedItem(owner, bucketId, { deadline: new Date(T0.getTime() + HOUR) });

    expect(updateItem(db, owner, id, { title: "pay the rent" }, T0)).toEqual({ ok: true });
    expect(itemOf(id)?.title).toBe("pay the rent");
  });

  it("refuses the same changes when they come through sync, and moves on", async () => {
    const { owner, bucketId } = await setup();
    const [bad, good] = [newItemId(), newItemId()];
    const device = crypto.randomUUID();

    const results = applyPush(
      db,
      owner,
      device,
      [
        { seq: 1, type: "item.create", id: bad, bucketId, title: "rent", deadline: null },
        {
          seq: 2,
          type: "item.create",
          id: good,
          bucketId,
          title: "rent",
          deadline: null,
          properties: { price: 3 },
        },
        { seq: 3, type: "item.patch", id: good, patch: { properties: { price: null } } },
      ],
      T0
    );

    expect(results).toEqual([
      { seq: 1, result: "rejected", reason: "Price is required" },
      { seq: 2, result: "applied" },
      { seq: 3, result: "rejected", reason: "Price is required" },
    ]);
    expect(itemOf(bad)).toBeUndefined();
    expect(itemOf(good)?.properties).toBe(JSON.stringify({ price: 3 }));
  });
});
