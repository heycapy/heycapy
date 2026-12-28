import { describe, expect, it } from "vitest";
import { checkFields, fieldKey } from "@heycapy/core/buckets/fields";

describe("fieldKey", () => {
  it("turns a label into the key its values are stored under", () => {
    expect(fieldKey("Monthly cost")).toBe("monthly_cost");
    expect(fieldKey("Price ($)")).toBe("price_");
  });

  it("gives a name without latin letters a plain key", () => {
    expect(fieldKey("राशि")).toBe("field");
    expect(fieldKey("राशि एक")).toBe("field");
  });
});

describe("checkFields", () => {
  it("accepts fields the editor makes, and template keys like autoRenew", () => {
    const result = checkFields([
      { key: "monthly_cost", label: "Monthly cost", type: "currency", currency: "₹" },
      { key: "autoRenew", label: "Auto-renew", type: "boolean" },
    ]);
    expect(result.ok).toBe(true);
  });

  function keys(input: unknown): string[] {
    const result = checkFields(input);
    if (!result.ok) throw new Error(result.error);
    return result.fields.map((f) => f.key);
  }

  it("keeps a renamed field's key", () => {
    expect(keys([{ key: "amount", label: "Price", type: "number" }])).toEqual(["amount"]);
  });

  it("gives new fields a key no other field has, wherever they are in the list", () => {
    expect(
      keys([
        { key: "", label: "Amount", type: "number" },
        { key: "amount", label: "Price", type: "number" },
        { label: "राशि", type: "text" },
        { label: "नोट", type: "text" },
      ])
    ).toEqual(["amount_2", "amount", "field", "field_2"]);
  });

  it("gives the longest name a key that still fits when it's taken", () => {
    const label = "a".repeat(100);
    const [first, second] = keys([
      { label, type: "text" },
      { label: `${label.slice(1)}b`, type: "text" },
    ]);
    expect(first).not.toBe(second);
  });

  it("refuses two fields with the same name", () => {
    expect(
      checkFields([
        { key: "amount", label: "Price", type: "number" },
        { key: "", label: "price ", type: "number" },
      ])
    ).toEqual({ ok: false, error: 'Two fields are called "price "' });
  });

  it("refuses two fields with the same key", () => {
    expect(
      checkFields([
        { key: "price", label: "Price", type: "number" },
        { key: "price", label: "price", type: "currency" },
      ])
    ).toEqual({ ok: false, error: 'Two fields share the key "price"' });
  });

  it("refuses a choice field without options", () => {
    expect(checkFields([{ key: "plan", label: "Plan", type: "select" }])).toEqual({
      ok: false,
      error: '"Plan" is a choice field and needs options',
    });
  });

  it("refuses an unknown type or a field without a label", () => {
    expect(checkFields([{ key: "x", label: "X", type: "colour" }]).ok).toBe(false);
    expect(checkFields([{ key: "x", label: "", type: "text" }]).ok).toBe(false);
  });
});
