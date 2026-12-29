import { beforeEach, describe, expect, it, vi } from "vitest";
import { LATEST_RELEASE, RELEASES, SEEN_RELEASE_KEY } from "@/settings/releases";
import { hasNews, sawNews } from "@/settings/whats-new";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
  },
}));
beforeEach(() => saved.clear());

describe("the dot on what's new", () => {
  it("isn't there for someone who just got the app", () => {
    expect(hasNews()).toBe(false);
    expect(hasNews()).toBe(false);
  });

  it("is there after an update, until the page is opened", () => {
    hasNews();
    saved.set(SEEN_RELEASE_KEY, "0.9");
    expect(hasNews()).toBe(true);
    expect(hasNews()).toBe(true);
    sawNews();
    expect(hasNews()).toBe(false);
  });
});

it("lists each release once, newest first", () => {
  const versions = RELEASES.map(({ version }) => version);
  const byNumber = [...versions].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  expect(versions).toEqual(byNumber);
  expect(new Set(versions).size).toBe(versions.length);
  expect(LATEST_RELEASE).toBe(versions[0]);
});
