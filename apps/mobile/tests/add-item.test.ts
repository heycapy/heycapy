import { beforeAll, afterAll, describe, expect, it } from "vitest";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { FieldDef } from "@heycapy/core/rules/schemas";
import { Mutation } from "@heycapy/core/sync/protocol";
import { buildItem, fieldHint, newDraft, parseNumber } from "@/add-item/draft";
import {
  allDay,
  dayText,
  timeText,
  withDate,
  withDay,
  withSomeTime,
  withTime,
} from "@/add-item/when";

const ID = "01900000-0000-7000-8000-000000000001";
const ZONE = "Asia/Kolkata";
const NOON = new Date("2026-12-27T06:30:00.000Z");

const zoneBefore = process.env.TZ;
beforeAll(() => void (process.env.TZ = ZONE));
afterAll(() => {
  if (zoneBefore === undefined) delete process.env.TZ;
  else process.env.TZ = zoneBefore;
});

const price: FieldDef = {
  key: "price",
  label: "Price",
  type: "currency",
  currency: "₹",
  validation: { required: true, min: 1 },
};
const site: FieldDef = { key: "site", label: "Site", type: "url" };
const when: FieldDef = { key: "when", label: "When", type: "datetime" };

const bucket = (fields: FieldDef[] = [], itemsRules = "{}") =>
  ({ id: 4, itemsRules, fieldSchema: JSON.stringify({ fields }) }) as unknown as SyncedBucket;

describe("buildItem", () => {
  const draft = { title: " buy milk ", notes: " ", due: "", properties: {} };

  it("makes a change the server's own check accepts", () => {
    const built = buildItem(bucket(), draft, ID);
    expect(built).toEqual({
      ok: true,
      mutation: {
        type: "item.create",
        id: ID,
        bucketId: 4,
        title: "buy milk",
        deadline: null,
        properties: null,
        description: undefined,
      },
    });
    if (built.ok) expect(Mutation.safeParse({ ...built.mutation, seq: 1 }).success).toBe(true);
  });

  it("needs a title and every required field", () => {
    expect(buildItem(bucket(), { ...draft, title: "  " }, ID)).toMatchObject({ ok: false });
    expect(buildItem(bucket([price]), draft, ID)).toEqual({
      ok: false,
      error: "Price is required",
    });
  });

  it("refuses values the field doesn't allow", () => {
    const build = (properties: Record<string, unknown>) =>
      buildItem(bucket([price, site]), { ...draft, properties }, ID).ok;
    expect(build({ price: 5 })).toBe(true);
    expect(build({ price: 0 })).toBe(false);
    expect(build({ price: NaN })).toBe(false);
    expect(build({ price: 5, site: "nope" })).toBe(false);
  });

  it("leaves out fields that were emptied again", () => {
    const properties = { price: 5, site: " ", when: "" };
    expect(buildItem(bucket([price, site, when]), { ...draft, properties }, ID)).toMatchObject({
      ok: true,
      mutation: { properties: { price: 5 } },
    });
  });

  it("takes a date and time picked for a field", () => {
    const picked = withDay("", "2026-12-30", "required", ZONE, NOON);
    const properties = { when: picked };
    expect(buildItem(bucket([when]), { ...draft, properties }, ID).ok).toBe(true);
  });
});

it("starts with the bucket's own due date", () => {
  expect(newDraft(bucket()).due).toBe("");
  const rules = JSON.stringify({ defaultDeadlineOffsetDays: 3 });
  expect(newDraft(bucket([], rules)).due).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

it("reads numbers with either decimal mark and refuses unclear ones", () => {
  expect(["", " 3.50 ", "3,5", "-2", "1,000", "1,000.50", "abc"].map(parseNumber)).toEqual([
    undefined,
    3.5,
    3.5,
    -2,
    NaN,
    NaN,
    NaN,
  ]);
});

it("says what a field needs", () => {
  expect(fieldHint(price)).toBe("required · ₹ · at least 1");
  expect(fieldHint(site)).toBe("");
});

describe("when", () => {
  const nine = "2026-12-30T03:30:00.000Z";

  it("a new day starts at nine, and keeps the time when the day changes", () => {
    expect(withDay("", "2026-12-30", "optional", ZONE, NOON)).toBe(nine);
    expect(withDate(nine, new Date(2026, 11, 31), "optional", ZONE, NOON)).toBe(
      "2026-12-31T03:30:00.000Z"
    );
  });

  it("an all-day date stays all day when the day changes", () => {
    const day = allDay(nine, ZONE);
    expect(day).toBe("2026-12-30");
    expect(withDay(day, "2026-12-31", "optional", ZONE, NOON)).toBe("2026-12-31");
    expect(withSomeTime(day, ZONE, NOON)).toBe(nine);
  });

  it("a time can be set, also midnight and late in the evening", () => {
    expect(withTime(nine, new Date(2026, 0, 1, 17, 45), ZONE)).toBe("2026-12-30T12:15:00.000Z");
    expect(withTime(nine, new Date(2026, 0, 1, 0, 5), ZONE)).toBe("2026-12-29T18:35:00.000Z");
    const late = new Date("2026-12-27T18:15:00.000Z");
    expect(withSomeTime("2026-12-27", ZONE, late)).toContain("T");
    expect(withDay("", "2026-12-27", "required", ZONE, late)).toContain("T");
  });

  it("a date field holds only the day", () => {
    expect(withDay("", "2026-12-30", "never", ZONE, NOON)).toBe("2026-12-30");
  });

  it("reads as the list does", () => {
    expect([dayText(nine), timeText(nine)]).toEqual(["Wed 30/12/26", "9:00 am"]);
  });
});
