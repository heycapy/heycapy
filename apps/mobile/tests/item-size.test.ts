import { beforeEach, describe, expect, it, vi } from "vitest";
import { dueLabel } from "@heycapy/core/items/due-label";
import { ITEM_SIZE_KEY } from "@/buckets/constants";
import { compactDue, roomyDue } from "@/buckets/due-text";
import { savedItemSize, saveItemSize } from "@/buckets/item-size";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
  },
}));
beforeEach(() => saved.clear());

describe("the size of items", () => {
  it("is roomy until another is picked", () => {
    expect(savedItemSize()).toBe("roomy");
    saveItemSize("compact");
    expect(savedItemSize()).toBe("compact");
    saved.set(ITEM_SIZE_KEY, "tiny");
    expect(savedItemSize()).toBe("roomy");
  });
});

describe("when an item is due", () => {
  const now = new Date(2026, 11, 30, 12);
  const texts = (at: Date, allDay: boolean, status = "active", inToday = false) => {
    const due = dueLabel({ at, allDay }, status, now);
    return [roomyDue, compactDue].map((text) => text(due, { allDay, inToday }));
  };

  it("fits next to the title when compact", () => {
    expect(texts(new Date(2026, 11, 30), true)).toEqual(["today", "today"]);
    expect(texts(new Date(2026, 11, 30, 15), false)).toEqual(["today, 3:00 pm", "today 3:00 pm"]);
    expect(texts(new Date(2026, 11, 28), true)).toEqual(["2d late · 28/12/26", "2d late"]);
    expect(texts(new Date(2026, 11, 31), true)).toEqual(["tomorrow · Thu", "tomorrow"]);
    expect(texts(new Date(2027, 0, 1), true)).toEqual(["in 2d · Fri", "Fri"]);
    expect(texts(new Date(2027, 1, 1), true)).toEqual(["in 33d · 01/02/27", "01/02/27"]);
    expect(texts(new Date(2026, 11, 28), true, "missed")).toEqual(["missed · 28/12/26", "missed"]);
  });

  it("leaves out in the today list what every item there has in common", () => {
    const inToday = (at: Date, allDay: boolean) => texts(at, allDay, "active", true);
    expect(inToday(new Date(2026, 11, 30), true)).toEqual(["", ""]);
    expect(inToday(new Date(2026, 11, 30, 15), false)).toEqual(["3:00 pm", "3:00 pm"]);
    expect(inToday(new Date(2026, 11, 30, 9), false)).toEqual(["late · 9:00 am", "late"]);
    expect(inToday(new Date(2026, 11, 28), true)).toEqual(["2d late", "2d late"]);
  });
});
