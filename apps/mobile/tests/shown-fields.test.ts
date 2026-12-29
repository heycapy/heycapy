import { expect, it } from "vitest";
import type { FieldDef } from "@heycapy/core/rules/schemas";
import { shownFields } from "@/buckets/shown-fields";

const ZONE = "Asia/Kolkata";
const field = (type: FieldDef["type"], more: Partial<FieldDef> = {}): FieldDef => ({
  key: "a",
  label: "a",
  type,
  showInRow: true,
  ...more,
});
const text = (def: FieldDef, value: unknown) =>
  shownFields([def], JSON.stringify({ a: value }), ZONE)[0]?.value;

it("shows the fields that are switched on and filled in, in the bucket's order", () => {
  const fields = [
    field("currency", { key: "price", label: "price", currency: "₹" }),
    field("text", { key: "note", label: "note", showInRow: false }),
    field("text", { key: "plan", label: "plan" }),
    field("text", { key: "card", label: "card" }),
  ];
  const properties = JSON.stringify({ plan: "family", note: "x", price: 119, card: " " });
  expect(shownFields(fields, properties, ZONE)).toEqual([
    { name: "price", value: "₹119.00" },
    { name: "plan", value: "family" },
  ]);
});

it("writes every kind of value so it can be read", () => {
  expect(text(field("boolean"), false)).toBe("no");
  expect(text(field("number"), 0)).toBe("0");
  expect(text(field("multiselect"), ["red", "blue"])).toBe("red, blue");
  expect(text(field("multiselect"), [])).toBeUndefined();
  expect(text(field("textarea"), "one\n\ntwo")).toBe("one two");
  expect(text(field("date"), "2026-12-30")).toBe("Wed 30/12/26");
  expect(text(field("datetime"), "2026-12-30T11:30:00.000Z")).toBe("Wed 30/12/26 5:00 pm");
  expect(text(field("date"), "soon")).toBe("soon");
});

it("cuts long names and values, so the next field still fits", () => {
  const [shown] = shownFields(
    [field("text", { label: "a very long field name" })],
    JSON.stringify({ a: "a value that goes on and on" }),
    ZONE
  );
  expect(shown).toEqual({ name: "a very long fie…", value: "a value that goes on…" });
});

it("shows nothing for an item without values or with broken ones", () => {
  for (const properties of [null, "", "{", "null", "3"]) {
    expect(shownFields([field("text")], properties, ZONE)).toEqual([]);
  }
});
