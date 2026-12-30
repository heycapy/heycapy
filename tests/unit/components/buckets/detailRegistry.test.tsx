import { expect, it, vi } from "vitest";
import { buildDetails, type DetailsInput } from "@/components/buckets/detailRegistry";
import { fieldChips } from "@/components/buckets/fieldChipText";
import type { FieldDef } from "@heycapy/core/rules/schemas";

const base: DetailsInput = {
  dateSlot: null,
  datePart: "2031-03-09",
  withStatus: true,
  status: "active",
  statuses: [{ name: "active", color: "#22c55e" }],
  bucketReminders: [0],
  assignee: { label: "everyone", set: false, field: null },
  onStatusChange: vi.fn(),
  onRecurringChange: vi.fn(),
  onRemindersChange: vi.fn(),
  onUrgentChange: vi.fn(),
};

const price: FieldDef = {
  key: "price",
  label: "price",
  type: "text",
  validation: { required: true },
} as FieldDef;

const ids = (input: DetailsInput) => buildDetails(input).map((e) => e.id);

it("lists the built-in details in chip order, then the bucket's fields", () => {
  const fields = fieldChips([price], {}, false);
  expect(ids({ ...base, fieldChips: fields })).toEqual([
    "repeat",
    "reminders",
    "urgent",
    "assignee",
    "status",
    "field:price",
  ]);
});

it("leaves out a detail whose handler or data is missing", () => {
  const input = {
    ...base,
    withStatus: false,
    assignee: undefined,
    onRecurringChange: undefined,
    bucketReminders: undefined,
    onUrgentChange: undefined,
  };
  expect(ids(input)).toEqual([]);
});

it("needs a date for repeat and reminders only, and counts them unset without one", () => {
  const entries = buildDetails({ ...base, datePart: "", reminders: [0] });
  const byId = Object.fromEntries(entries.map((e) => [e.id, e]));
  expect(byId.repeat?.needsDate).toBe(true);
  expect(byId.reminders?.needsDate).toBe(true);
  expect(byId.reminders?.set).toBe(false);
  expect(byId.assignee?.needsDate).toBe(false);
  expect(byId.status?.needsDate).toBe(false);
});

it("carries a field's required and set state and flags it invalid once attempted", () => {
  const [empty] = buildDetails({ ...base, fieldChips: fieldChips([price], {}, true) }).slice(-1);
  expect(empty).toMatchObject({ required: true, set: false, invalid: true, fieldKey: "price" });
  const [filled] = buildDetails({
    ...base,
    fieldChips: fieldChips([price], { price: "9" }, true),
  }).slice(-1);
  expect(filled).toMatchObject({ required: false, set: true, invalid: false, label: "9" });
});

it("shows the status with its colour", () => {
  const status = buildDetails(base).find((e) => e.id === "status");
  expect(status).toMatchObject({ label: "active", dot: "#22c55e", set: true });
});

it("offers a clear action only on a detail that holds a value", () => {
  const onRecurringChange = vi.fn();
  const onRemindersChange = vi.fn();
  const onFieldClear = vi.fn();
  const clearAssignee = vi.fn();
  const fields = fieldChips([price], { price: "12" }, false);
  const input: DetailsInput = {
    ...base,
    reminders: [60, 0],
    recurring: { enabled: true, frequency: "daily", interval: 1, endDate: null },
    assignee: { label: "sam", set: true, field: null, clear: clearAssignee },
    fieldChips: fields,
    onRecurringChange,
    onRemindersChange,
    onFieldClear,
  };
  const byId = Object.fromEntries(buildDetails(input).map((e) => [e.id, e]));

  byId.repeat?.clear?.();
  byId.reminders?.clear?.();
  byId.assignee?.clear?.();
  byId["field:price"]?.clear?.();
  expect(onRecurringChange).toHaveBeenCalledWith(null);
  expect(onRemindersChange).toHaveBeenCalledWith([0]);
  expect(clearAssignee).toHaveBeenCalled();
  expect(onFieldClear).toHaveBeenCalledWith("price");
  expect(byId.status?.clear).toBeUndefined();

  const empty = Object.fromEntries(buildDetails(base).map((e) => [e.id, e]));
  expect(empty.repeat?.clear).toBeUndefined();
  expect(empty.reminders?.clear).toBeUndefined();
  expect(empty.assignee?.clear).toBeUndefined();
});

it("offers urgent only with a date", () => {
  expect(ids({ ...base, datePart: "" })).not.toContain("urgent");
});

it("counts the early reminders, and says when there are none at all", () => {
  const chip = (reminders: number[]) =>
    buildDetails({ ...base, reminders }).find((e) => e.id === "reminders");
  expect(chip([0])).toMatchObject({ label: "early reminder", set: false });
  expect(chip([60, 15, 0])).toMatchObject({ prefix: "early reminder", label: "2 set", set: true });
  expect(chip([])).toMatchObject({ prefix: undefined, label: "no reminders", set: true });
});
