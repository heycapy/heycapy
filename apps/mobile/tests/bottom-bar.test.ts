import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  bottomBar,
  canHide,
  moveBarButton,
  readBottomBar,
  showBarButton,
} from "@/buckets/bottom-bar";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
  },
}));
beforeEach(() => saved.clear());

const AT_FIRST = { order: ["lists", "capy", "add"], hidden: [] };

describe("arranging the bottom bar", () => {
  it("starts with everything where it always was", () => {
    expect(bottomBar()).toEqual(AT_FIRST);
  });

  it("moves a button to a new place and keeps it", () => {
    moveBarButton("add", 0);
    expect(bottomBar().order).toEqual(["add", "lists", "capy"]);
    moveBarButton("lists", 2);
    expect(bottomBar().order).toEqual(["add", "capy", "lists"]);
    moveBarButton("lists", 2);
    expect(bottomBar().order).toEqual(["add", "capy", "lists"]);
  });

  it("brings a hidden button back where it was", () => {
    moveBarButton("capy", 0);
    showBarButton("capy", false);
    showBarButton("capy", false);
    expect(bottomBar()).toEqual({ order: ["capy", "lists", "add"], hidden: ["capy"] });
    showBarButton("capy", true);
    expect(bottomBar()).toEqual({ order: ["capy", "lists", "add"], hidden: [] });
  });

  it("never hides the list picker or add", () => {
    showBarButton("lists", false);
    showBarButton("add", false);
    expect(bottomBar().hidden).toEqual([]);
    expect([canHide("lists"), canHide("capy"), canHide("add")]).toEqual([false, true, false]);
  });
});

describe("reading what was saved", () => {
  it.each([
    ["nothing", null],
    ["something broken", "{order"],
    ["another shape", '{"order":5,"hidden":"capy"}'],
    ["a list", "[1]"],
  ])("falls back on %s", (_, json) => {
    expect(readBottomBar(json)).toEqual(AT_FIRST);
  });

  it("drops buttons it doesn't know and doubles, and fits in missing ones", () => {
    const json = JSON.stringify({ order: ["add", "gone", "add", "lists"], hidden: ["gone"] });
    expect(readBottomBar(json)).toEqual({ order: ["add", "lists", "capy"], hidden: [] });
  });
});
