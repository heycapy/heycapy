import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_LOOK, LOOK_STORAGE_KEY, LOOKS } from "@/looks/constants";
import { savedLook, saveLook } from "@/looks/look-store";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
  },
}));
beforeEach(() => saved.clear());

describe("the look kept on the phone", () => {
  it("is the one picked last", () => {
    for (const look of LOOKS) {
      saveLook(look);
      expect(savedLook()).toBe(look);
    }
  });

  it("is the default before one is picked, or when a look no longer exists", () => {
    expect(savedLook()).toBe(DEFAULT_LOOK);
    saved.set(LOOK_STORAGE_KEY, "retired-look");
    expect(savedLook()).toBe(DEFAULT_LOOK);
  });
});
