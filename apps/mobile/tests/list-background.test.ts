import { beforeEach, describe, expect, it, vi } from "vitest";
import { LIST_BACKGROUND_KEY } from "@/buckets/constants";
import { savedListBackground, saveListBackground } from "@/buckets/list-background";
import { paperPath } from "@/buckets/paper-path";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
  },
}));
beforeEach(() => saved.clear());

it("is none until another background is picked", () => {
  expect(savedListBackground()).toBe("none");
  saveListBackground("grid");
  expect(savedListBackground()).toBe("grid");
  saved.set(LIST_BACKGROUND_KEY, "stripes");
  expect(savedListBackground()).toBe("none");
});

describe("the lines on the paper", () => {
  const sheet = { width: 60, height: 50, cell: 24, left: 40, top: 12 };

  it("run both ways for a grid, starting with the first square from the side", () => {
    expect(paperPath("grid", sheet)).toBe("M0 12H60M0 36H60M16 0V50M40 0V50");
  });

  it("only hold the dots for dots, on the corners of the same squares", () => {
    expect(paperPath("dots", sheet)).toBe("M16 12H60M16 36H60");
  });
});
