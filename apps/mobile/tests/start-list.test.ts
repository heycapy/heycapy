import { beforeEach, describe, expect, it, vi } from "vitest";
import { TODAY } from "@/buckets/constants";
import { START_LIST_KEY } from "@/settings/constants";
import { firstList, savedStartList, saveLastList, saveStartList } from "@/settings/start-list";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
  },
}));
beforeEach(() => saved.clear());

describe("the list the app opens on", () => {
  it("is today until something else is picked, also after using a bucket", () => {
    expect(firstList()).toBe(TODAY);
    saveLastList("7");
    expect(firstList()).toBe(TODAY);
  });

  it("is the last one used when that is picked", () => {
    saveLastList("7");
    saveStartList("last used");
    expect(firstList()).toBe("7");
    saveLastList(TODAY);
    expect(firstList()).toBe(TODAY);
  });

  it("is today when none has been used yet, or the choice no longer exists", () => {
    saveStartList("last used");
    expect(firstList()).toBe(TODAY);
    saveLastList("7");
    saved.set(START_LIST_KEY, "retired");
    expect(savedStartList()).toBe("today");
    expect(firstList()).toBe(TODAY);
  });
});
