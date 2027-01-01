import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  bottomBar,
  canHide,
  moveBarButton,
  readBottomBar,
  showBarButton,
  shownButtons,
  sizeBar,
} from "@/buckets/bottom-bar";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
  },
}));
beforeEach(() => saved.clear());

const SIZES = { lists: "name", add: "wide" };
const AT_FIRST = {
  order: ["lists", "search", "capy", "add"],
  hidden: ["search", "capy"],
  sizes: SIZES,
};

describe("arranging the bottom bar", () => {
  it("starts with the bucket and a wide add, without search and capy", () => {
    expect(bottomBar()).toEqual(AT_FIRST);
  });

  it("moves a button to a new place and keeps it", () => {
    showBarButton("search", true);
    showBarButton("capy", true);
    moveBarButton("add", 0);
    expect(bottomBar().order).toEqual(["add", "lists", "search", "capy"]);
    moveBarButton("lists", 3);
    moveBarButton("lists", 3);
    expect(bottomBar().order).toEqual(["add", "search", "capy", "lists"]);
  });

  it("moves past the buttons that are not in the bar", () => {
    moveBarButton("add", 0);
    expect(shownButtons(bottomBar())).toEqual(["add", "lists"]);
    expect(bottomBar().order).toEqual(["add", "search", "capy", "lists"]);
    showBarButton("capy", true);
    expect(shownButtons(bottomBar())).toEqual(["add", "capy", "lists"]);
    moveBarButton("capy", 2);
    expect(shownButtons(bottomBar())).toEqual(["add", "lists", "capy"]);
  });

  it("brings a hidden button back where it was", () => {
    showBarButton("capy", true);
    moveBarButton("capy", 0);
    showBarButton("capy", false);
    const order = ["capy", "search", "lists", "add"];
    showBarButton("capy", true);
    expect(bottomBar()).toEqual({ order, hidden: ["search"], sizes: SIZES });
    showBarButton("capy", false);
    showBarButton("capy", false);
    expect(bottomBar()).toEqual({ order, hidden: ["search", "capy"], sizes: SIZES });
  });

  it("never hides the bucket or add", () => {
    showBarButton("lists", false);
    showBarButton("add", false);
    expect(bottomBar().hidden).toEqual(["search", "capy"]);
    expect([canHide("lists"), canHide("capy"), canHide("add")]).toEqual([false, true, false]);
  });

  it("keeps each size on its own, also when buttons move or go", () => {
    sizeBar({ lists: "icon" });
    sizeBar({ add: "small" });
    moveBarButton("add", 0);
    showBarButton("search", true);
    expect(bottomBar()).toEqual({
      order: ["add", "search", "capy", "lists"],
      hidden: ["capy"],
      sizes: { lists: "icon", add: "small" },
    });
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
    expect(readBottomBar(json)).toEqual({
      order: ["add", "lists", "search", "capy"],
      hidden: ["search", "capy"],
      sizes: SIZES,
    });
  });

  it("leaves capy in a bar that was arranged when it was there from the start", () => {
    const json = JSON.stringify({ order: ["add", "lists", "search", "capy"], hidden: ["search"] });
    expect(readBottomBar(json).hidden).toEqual(["search"]);
  });

  it.each([
    ["an unknown size", { lists: "huge", add: 3 }],
    ["another shape", "wide"],
  ])("falls back on the usual sizes for %s", (_, sizes) => {
    expect(readBottomBar(JSON.stringify({ sizes })).sizes).toEqual(SIZES);
  });

  it("keeps search hidden for a bar arranged before there was search, until it is shown", () => {
    const before = JSON.stringify({ order: ["add", "capy", "lists"], hidden: ["capy"] });
    saved.set("bottomBar", before);
    const order = ["add", "capy", "lists", "search"];
    expect(bottomBar()).toEqual({ order, hidden: ["search", "capy"], sizes: SIZES });
    showBarButton("search", true);
    expect(bottomBar()).toEqual({ order, hidden: ["capy"], sizes: SIZES });
  });
});
