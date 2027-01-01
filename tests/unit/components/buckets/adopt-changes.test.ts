import { expect, it } from "vitest";
import { adoptChanges } from "@/components/buckets/adopt-changes";
import type { InlineDraft } from "@heycapy/core/items/edit-draft";

const saved: InlineDraft = {
  title: "call mum",
  description: "",
  deadline: "2027-01-02",
  recurring: null,
  status: "active",
  reminders: [0],
  urgent: false,
  assigneeIds: [1],
  properties: { cost: 3 },
};

it("takes in what changed on the item and keeps what was typed", () => {
  const draft = { ...saved, title: "call mum and dad" };
  const fresh = { ...saved, status: "completed", assigneeIds: [1, 2] };
  expect(adoptChanges(saved, draft, fresh)).toEqual({ ...fresh, title: "call mum and dad" });
});

it("something typed over wins against a change to the same thing", () => {
  const draft = { ...saved, title: "typed" };
  expect(adoptChanges(saved, draft, { ...saved, title: "changed elsewhere" })).toBeNull();
});

it("an equal copy of the item changes nothing", () => {
  expect(adoptChanges(saved, saved, structuredClone(saved))).toBeNull();
});
