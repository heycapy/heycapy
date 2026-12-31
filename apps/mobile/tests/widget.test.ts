import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { StoredRecord } from "@heycapy/core/sync/types";
import type { Snapshot } from "@/sync/snapshot";
import { THEMES } from "@/theme/themes";
import { clearLists, onWidgetTick, showLists, waitingTicks } from "@/widget/widget";
import { readWidgetLink } from "@/widget/widget-link";
import { widgetLists } from "@/widget/widget-lists";
import { saveWidgetTicks } from "@/widget/widget-ticks";

const phone = vi.hoisted(() => {
  type Tick = { item: string; done: boolean; at: number };
  const waiting: Tick[] = [];
  const listeners = new Set<() => void>();
  return {
    waiting,
    listeners,
    show: vi.fn(async () => {}),
    clear: vi.fn(async () => {}),
    ticks: async () => [...waiting],
    tickSaved: async (item: string, at: number) => {
      const index = waiting.findIndex((tick) => tick.item === item && tick.at === at);
      if (index >= 0) waiting.splice(index, 1);
    },
    addListener: (_event: string, listener: () => void) => {
      listeners.add(listener);
      return { remove: () => void listeners.delete(listener) };
    },
  };
});
vi.mock("expo", () => ({ requireOptionalNativeModule: () => phone }));

const zoneBefore = process.env.TZ;
beforeAll(() => void (process.env.TZ = "Asia/Kolkata"));
afterAll(() => {
  if (zoneBefore === undefined) delete process.env.TZ;
  else process.env.TZ = zoneBefore;
});

const ME = 1;
const CREATED = "2026-01-01T00:00:00.000Z";
const LATE_IN_KOLKATA = "2026-12-27T14:30:00.000Z";

const bucket = (id: number, data: object = {}) => ({
  entity: "bucket",
  id: String(id),
  key: `bucket:${id}`,
  bucketId: id,
  data: {
    id,
    name: `bucket ${id}`,
    icon: null,
    itemsRules: "{}",
    sortOrder: id,
    archivedAt: null,
    deletedAt: null,
    createdAt: CREATED,
    ...data,
  },
});

const item = (id: string, bucketId: number, data: object = {}) => ({
  entity: "item",
  id,
  key: `item:${id}`,
  bucketId,
  data: {
    id,
    bucketId,
    title: id,
    deadline: null,
    deadlineTimezone: "Asia/Kolkata",
    status: "active",
    deletedAt: null,
    createdAt: CREATED,
    updatedAt: CREATED,
    sortOrder: 0,
    assigneeIds: [],
    ...data,
  },
});

function theme(id: string) {
  const found = THEMES.find((each) => each.id === id);
  if (!found) throw new Error(`no ${id}`);
  return found;
}
const themes = { dark: theme("nord"), light: theme("capy") };

const lists = (...records: object[]) =>
  widgetLists(
    {
      records: records as StoredRecord[],
      queue: [],
      readAt: new Date(LATE_IN_KOLKATA),
    } as unknown as Snapshot,
    ME,
    themes
  );

describe("what the widget gets", () => {
  it("has the open items of every bucket in their own order", () => {
    const { items } = lists(
      bucket(1),
      bucket(2, { itemsRules: JSON.stringify({ sortBy: "deadline" }) }),
      item("second", 1, { sortOrder: 2 }),
      item("first", 1, { sortOrder: 1 }),
      item("done", 1, { status: "completed" }),
      item("dated", 2, { sortOrder: 2, deadline: LATE_IN_KOLKATA }),
      item("undated", 2, { sortOrder: 1 })
    );
    expect(items.map(({ id }) => id)).toEqual(["first", "second", "undated", "dated"]);
  });

  it("keeps an item ticked just now in its place, so it can be unticked", () => {
    const ago = (ms: number) => ({
      status: "completed",
      completedAt: new Date(Date.parse(LATE_IN_KOLKATA) - ms).toISOString(),
    });
    const { items } = lists(
      bucket(1),
      item("first", 1, { sortOrder: 1 }),
      item("just now", 1, { sortOrder: 2, ...ago(5_000) }),
      item("before", 1, { sortOrder: 3, ...ago(120_000) }),
      item("last", 1, { sortOrder: 4 })
    );
    expect(items.map(({ id, done }) => [id, done])).toEqual([
      ["first", undefined],
      ["just now", true],
      ["last", undefined],
    ]);
  });

  it("says how each bucket looks, is sorted and whether it takes items", () => {
    const { buckets } = lists(
      bucket(1, { name: "home", icon: "🏠" }),
      bucket(2, { itemsRules: JSON.stringify({ sortBy: "created_at", readonly: true }) }),
      bucket(3, { archivedAt: CREATED })
    );
    expect(buckets).toEqual([
      { id: 1, name: "🏠 home", color: 0, sort: "manual", canChange: true },
      { id: 2, name: "bucket 2", color: 1, sort: "created_at", canChange: false },
    ]);
  });

  it("gives a moment for a time, and a date for all day, which is the same on any clock", () => {
    const { items } = lists(
      bucket(1),
      item("timed", 1, { deadline: LATE_IN_KOLKATA }),
      item("whole day", 1, { sortOrder: 1, deadline: "2026-12-26T18:30:00.000Z" }),
      item("undated", 1, { sortOrder: 2 })
    );
    const added = Date.parse(CREATED);
    expect(items).toEqual([
      { id: "timed", title: "timed", bucket: 1, added, at: Date.parse(LATE_IN_KOLKATA) },
      { id: "whole day", title: "whole day", bucket: 1, added, day: "2026-12-27" },
      { id: "undated", title: "undated", bucket: 1, added },
    ]);
  });

  it("has the colors for a dark and a light phone", () => {
    const { dark, light } = lists(bucket(1));
    expect(dark.background).toBe(themes.dark.colors.background);
    expect(light.background).toBe(themes.light.colors.background);
    const colors = [dark, light].flatMap(({ buckets, ...rest }) => [
      ...Object.values(rest),
      ...buckets,
    ]);
    for (const color of colors) expect(color).toMatch(/^#[0-9a-f]{6}$/i);
  });
});

describe("handing it over", () => {
  beforeEach(async () => {
    await clearLists();
    vi.clearAllMocks();
  });

  it("happens once for the same lists, and again after they were cleared", async () => {
    await showLists("a");
    await showLists("a");
    expect(phone.show).toHaveBeenCalledTimes(1);
    await clearLists();
    await showLists("a");
    expect(phone.show).toHaveBeenCalledTimes(2);
  });

  it("is tried again after it failed", async () => {
    phone.show.mockRejectedValueOnce(new Error("full"));
    await expect(showLists("a")).rejects.toThrow("full");
    await showLists("a");
    expect(phone.show).toHaveBeenCalledTimes(2);
  });
});

describe("items ticked on the widget", () => {
  beforeEach(() => void phone.waiting.splice(0));

  it("are done, or open again, and forgotten once saved", async () => {
    phone.waiting.push({ item: "a", done: true, at: 1 }, { item: "b", done: false, at: 2 });
    const change = vi.fn(async () => true);
    await saveWidgetTicks(new Set(["a", "b"]), change);
    expect(change.mock.calls).toEqual([
      [{ type: "item.patch", id: "a", patch: { status: "completed" } }],
      [{ type: "item.patch", id: "b", patch: { status: "active" } }],
    ]);
    expect(await waitingTicks()).toEqual([]);
  });

  it("wait for the next time when one can't be saved", async () => {
    phone.waiting.push({ item: "a", done: true, at: 1 }, { item: "b", done: true, at: 2 });
    await saveWidgetTicks(new Set(["a", "b"]), async (m) => "id" in m && m.id === "b");
    expect((await waitingTicks()).map((tick) => tick.item)).toEqual(["a"]);
  });

  it("are saved again when unticked while the tick was being saved", async () => {
    phone.waiting.push({ item: "a", done: true, at: 1 });
    await saveWidgetTicks(new Set(["a"]), async () => {
      phone.waiting.splice(0, 1, { item: "a", done: false, at: 2 });
      return true;
    });
    expect(await waitingTicks()).toEqual([{ item: "a", done: false, at: 2 }]);
  });

  it("are left alone when gone or no longer theirs to change", async () => {
    phone.waiting.push({ item: "a", done: true, at: 1 });
    const change = vi.fn(async () => true);
    await saveWidgetTicks(new Set(), change);
    expect(change).not.toHaveBeenCalled();
    expect(await waitingTicks()).toEqual([]);
  });

  it("are heard of until the app stops listening", () => {
    const heard = vi.fn();
    const stop = onWidgetTick(heard);
    phone.listeners.forEach((listener) => listener());
    stop();
    phone.listeners.forEach((listener) => listener());
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe("a tap on the widget", () => {
  it("opens its list, or the add drawer for it", () => {
    expect(readWidgetLink("heycapy://widget?bucket=12")).toEqual({ bucket: "12" });
    expect(readWidgetLink("heycapy://widget?bucket=12&add=1")).toEqual({
      bucket: "12",
      add: { bucket: "12" },
    });
    expect(readWidgetLink("heycapy://widget?bucket=today&add=1")).toEqual({
      bucket: "today",
      add: { from: "today" },
    });
  });

  it("is not any other link", () => {
    for (const url of ["heycapy://", "heycapy://widget", "heycapy://widget?bucket=x"]) {
      expect(readWidgetLink(url)).toBeNull();
    }
  });
});
