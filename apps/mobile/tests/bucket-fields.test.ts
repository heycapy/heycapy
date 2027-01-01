import { describe, expect, it } from "vitest";
import type { FieldDef } from "@heycapy/core/rules/schemas";
import { FIELD_NAME_TAKEN, NO_CHOICES_YET } from "@/bucket-settings/constants";
import {
  draftOf,
  fieldsWith,
  isChanged,
  NEW_FIELD,
  savedText,
} from "@/bucket-settings/field-draft";

const amount: FieldDef = {
  key: "amount",
  label: "amount",
  type: "currency",
  currency: "₹",
  showInRow: true,
  icon: "💸",
  validation: { min: 1, required: true },
};
const plan: FieldDef = { key: "plan", label: "plan", type: "select", options: ["basic", "pro"] };
const FIELDS = [amount, plan];

function saved(draft: Parameters<typeof fieldsWith>[1]): FieldDef[] {
  const result = fieldsWith(FIELDS, draft);
  if (!result.ok) throw new Error(result.error);
  return result.fields;
}

describe("changing a bucket's field", () => {
  it("has nothing to save until something is changed", () => {
    for (const field of FIELDS) expect(isChanged(FIELDS, draftOf(field))).toBe(false);
    expect(isChanged(FIELDS, { ...draftOf(plan), inList: true })).toBe(true);
  });

  it("keeps the key, the place and what the app doesn't show when it's renamed", () => {
    expect(saved({ ...draftOf(amount), name: " price " })).toEqual([
      { ...amount, label: "price" },
      plan,
    ]);
  });

  it("keeps the old name when it was emptied", () => {
    expect(saved({ ...draftOf(amount), name: " ", inList: false })[0]).toMatchObject({
      label: "amount",
      showInRow: false,
    });
  });

  it("drops what belongs to the old kind", () => {
    expect(saved({ ...draftOf(amount), type: "text" })[0]).toEqual({
      key: "amount",
      label: "amount",
      type: "text",
      icon: "💸",
      showInRow: true,
      validation: { required: true },
    });
  });

  it("reads choices between commas, each once", () => {
    const [, field] = saved({ ...draftOf(plan), choices: "basic, , pro,team ,pro" });
    expect(field.options).toEqual(["basic", "pro", "team"]);
  });

  it("asks for a choice, and for a name no other field has", () => {
    expect(fieldsWith(FIELDS, { ...draftOf(plan), choices: " , " })).toEqual({
      ok: false,
      error: NO_CHOICES_YET,
    });
    expect(fieldsWith(FIELDS, { ...draftOf(plan), name: "Amount" })).toEqual({
      ok: false,
      error: FIELD_NAME_TAKEN,
    });
  });
});

describe("adding a field", () => {
  it("comes last with a key of its own", () => {
    const renamed = [{ ...amount, label: "price" }];
    const result = fieldsWith(renamed, { ...NEW_FIELD, name: "amount" });
    expect(result.ok && result.fields.map(({ key, label }) => [key, label])).toEqual([
      ["amount", "price"],
      ["amount_2", "amount"],
    ]);
  });

  it("isn't saved without a name", () => {
    expect(isChanged(FIELDS, { ...NEW_FIELD, type: "select" })).toBe(false);
    expect(isChanged(FIELDS, { ...NEW_FIELD, name: "note" })).toBe(true);
  });
});

it("says what was saved", () => {
  expect(savedText(FIELDS, { ...NEW_FIELD, name: " note " })).toBe("“note” added");
  expect(savedText(FIELDS, { ...draftOf(plan), name: "tier" })).toBe("“tier” saved");
  expect(savedText(FIELDS, { ...draftOf(plan), name: "", inList: true })).toBe("“plan” saved");
});
