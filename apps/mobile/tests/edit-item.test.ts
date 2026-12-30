import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { every } from "@heycapy/core/items/repeat-choices";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { CUSTOM_REPEAT } from "@heycapy/core/items/constants";
import type { SyncedItem } from "@heycapy/core/items/list";
import type { FieldDef } from "@heycapy/core/rules/schemas";
import { Mutation } from "@heycapy/core/sync/protocol";
import { neededFields, type Draft } from "@/item-form/draft";
import { draftOf, editError, editPatch } from "@/item-form/edit";
import type { Person } from "@/item-form/people";
import { withAssigned, withTitle } from "@/item-form/title";

const ID = "01900000-0000-7000-8000-000000000001";
const NOON = new Date("2026-12-27T06:30:00.000Z");
const zoneBefore = process.env.TZ;
beforeAll(() => void (process.env.TZ = "Asia/Kolkata"));
afterAll(() => {
  if (zoneBefore === undefined) delete process.env.TZ;
  else process.env.TZ = zoneBefore;
});

const you: Person = { userId: 1, name: "you", isYou: true, timezone: "Asia/Kolkata" };
const sam: Person = { userId: 2, name: "sam", isYou: false, timezone: "Europe/London" };
const people = [you, sam];

const item = (over: Partial<SyncedItem> = {}) =>
  ({
    id: ID,
    title: "pay rent",
    description: null,
    deadline: new Date("2026-12-30T03:30:00.000Z"),
    deadlineTimezone: "Asia/Kolkata",
    recurring: null,
    status: "active",
    reminderOffsets: null,
    urgent: false,
    assigneeIds: [1, 2],
    properties: null,
    ...over,
  }) as SyncedItem;

const patchFrom = (from: SyncedItem, changed: Partial<Draft>) =>
  editPatch(from, { ...draftOf(from, people), ...changed }, people);

describe("editPatch", () => {
  it("is empty for an item that was only opened", () => {
    const weekly = { ...every("daily"), anchorDay: 30 };
    for (const opened of [
      item(),
      item({ deadline: null, deadlineTimezone: null, description: "two\nlines " }),
      item({ deadline: new Date("2026-12-29T18:30:00.000Z") }),
      item({ recurring: JSON.stringify(weekly), reminderOffsets: [0, 60] }),
      item({ recurring: JSON.stringify({ ...weekly, enabled: false }) }),
      item({ assigneeIds: [2] }),
      item({ assigneeIds: [] }),
      // 9 has left the bucket
      item({ assigneeIds: [2, 9] }),
      item({ properties: JSON.stringify({ price: 5, site: "", plan: null }) }),
    ]) {
      expect(patchFrom(opened, {})).toEqual({});
    }
  });

  it("sends urgent alone when only that changed", () => {
    const patch = patchFrom(item(), { urgent: true });
    expect(patch).toEqual({ urgent: true });
    expect(Mutation.safeParse({ seq: 1, type: "item.patch", id: ID, patch }).success).toBe(true);
    expect(patchFrom(item({ urgent: true }), { urgent: false })).toEqual({ urgent: false });
  });

  it("names the day of a monthly repeat, as the server would keep the old one", () => {
    const monthly = { ...CUSTOM_REPEAT, anchorDay: 31 };
    const from = item({ recurring: JSON.stringify(monthly) });
    expect(patchFrom(from, { recurring: CUSTOM_REPEAT }).recurring?.anchorDay).toBe(30);
    // The day on the due date's clock, already the 31st in UTC+5:30
    const late = { recurring: CUSTOM_REPEAT, due: "2026-12-30T19:00:00.000Z" };
    expect(patchFrom(item(), late).recurring?.anchorDay).toBe(31);
    expect(patchFrom(item(), { recurring: every("daily") }).recurring).toEqual(every("daily"));
  });

  it("holds only what changed, in a form the server accepts", () => {
    const from = item({ description: "old", properties: '{"price":5,"site":"x"}' });
    const patch = patchFrom(from, {
      title: " pay the rent ",
      notes: "",
      due: "",
      properties: { price: 5, site: " " },
    });
    expect(patch).toEqual({
      title: "pay the rent",
      description: null,
      deadline: null,
      clock: null,
      properties: { price: 5 },
    });
    expect(Mutation.safeParse({ seq: 1, type: "item.patch", id: ID, patch }).success).toBe(true);
    expect(patchFrom(from, { properties: {} })).toEqual({ properties: null });
  });

  it("moves the time to the clock of the one person it is given to", () => {
    const from = item();
    const given = withAssigned(draftOf(from, people), people, [2], NOON);
    expect(editPatch(from, given, people)).toEqual({
      assigneeIds: [2],
      deadline: "2026-12-30T09:00:00.000Z",
      clock: "Europe/London",
    });
  });

  it("leaves the due date alone when a date is typed in the title", () => {
    const from = item();
    const typed = withTitle(draftOf(from, people), "pay rent tomorrow", "Asia/Kolkata", NOON);
    expect(editPatch(from, typed, people)).toEqual({ title: "pay rent tomorrow" });
  });
});

describe("editError", () => {
  const price: FieldDef = {
    key: "price",
    label: "Price",
    type: "number",
    validation: { required: true },
  };
  const bucket = { fieldSchema: JSON.stringify({ fields: [price] }) } as unknown as SyncedBucket;
  const errorFor = (from: SyncedItem, changed: Partial<Draft>) =>
    editError(bucket, { ...draftOf(from, people), ...changed }, patchFrom(from, changed));

  it("asks for a title", () => {
    expect(errorFor(item(), { title: "  " })).toBe("give it a title first");
  });

  it("checks the bucket's fields only when they changed", () => {
    expect(errorFor(item(), { title: "new" })).toBeNull();
    const filled = item({ properties: '{"price":5}' });
    expect(errorFor(filled, { properties: { price: undefined } })).toBe("Price is required");
    expect(errorFor(filled, { properties: { price: 6 } })).toBeNull();
  });
});

describe("the bucket's own fields", () => {
  const field = (key: string, required = false): FieldDef => ({
    key,
    label: key,
    type: "text",
    validation: { required },
  });
  const fields = [field("price"), field("plan"), field("paid"), field("card", true)];

  it("are shown when filled in or required, in the bucket's order", () => {
    expect(neededFields(fields, {})).toEqual(["card"]);
    expect(neededFields(fields, { paid: false, price: 0, plan: "  " })).toEqual([
      "price",
      "paid",
      "card",
    ]);
  });
});
