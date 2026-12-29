import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlannedReminder } from "@heycapy/core/reminders/plan";
import { saveTicks } from "@/reminders/alarm-ticks";
import {
  alarmId,
  alarmPermission,
  askForAlarms,
  endAlarms,
  onTick,
  setAlarms,
  tickedItems,
} from "@/reminders/alarms";
import { notificationsFor } from "@/reminders/notifications";

const phone = vi.hoisted(() => {
  const set = new Map<string, { title: string; at: number }>();
  const rung = new Map<string, string>();
  const ticks = new Set<string>();
  const listeners = new Set<() => void>();
  const state = { room: Infinity };
  return {
    set,
    rungAlarms: rung,
    ticks,
    listeners,
    state,
    permission: async () => "unasked",
    ask: async () => "allowed",
    scheduled: async () => [...set.keys()],
    rung: async () => [...rung].map(([id, itemId]) => ({ id, itemId })),
    schedule: async (id: string, _itemId: string, title: string, at: number) => {
      if (set.size >= state.room) return false;
      set.set(id, { title, at });
      return true;
    },
    cancel: async (id: string) => {
      set.delete(id);
      rung.delete(id);
    },
    ticked: async () => [...ticks],
    clearTick: async (id: string) => void ticks.delete(id),
    addListener: (_event: string, listener: () => void) => {
      listeners.add(listener);
      return { remove: () => void listeners.delete(listener) };
    },
  };
});
vi.mock("expo", () => ({ requireOptionalNativeModule: () => phone }));
beforeEach(() => {
  phone.set.clear();
  phone.rungAlarms.clear();
  phone.ticks.clear();
  phone.state.room = Infinity;
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const planned = (id: string, inMins: number, title = id): PlannedReminder => ({
  id,
  title,
  body: "home",
  bucketId: 1,
  itemId: `item ${id}`,
  at: new Date(Date.now() + inMins * 60_000),
});
const titles = () => [...phone.set.values()].map(({ title }) => title);

describe("alarms on the phone", () => {
  it("asks the phone", async () => {
    expect(await alarmPermission()).toBe("unasked");
    expect(await askForAlarms()).toBe("allowed");
  });

  it("are set at the item's time, under an id the phone accepts", async () => {
    const alarm = planned("a", 5);
    const ringing = await setAlarms([alarm]);
    expect([...ringing]).toEqual([alarmId(alarm)]);
    expect(alarmId(alarm)).toMatch(UUID);
    expect(phone.set.get(alarmId(alarm))).toEqual({ title: "a", at: alarm.at.getTime() });
  });

  it("follow a new title and an item that is gone", async () => {
    const [a, b] = [planned("a", 5), planned("b", 6)];
    await setAlarms([a, b]);
    await setAlarms([{ ...a, title: "renamed" }]);
    expect(titles()).toEqual(["renamed"]);
    expect((await setAlarms([])).size).toBe(0);
  });

  it("are only those the phone had room for", async () => {
    phone.state.room = 1;
    const alarms = [planned("a", 5), planned("b", 6)];
    const ringing = await setAlarms(alarms);
    expect(titles()).toEqual(["a"]);
    expect(notificationsFor([], alarms, ringing).map(({ id }) => id)).toEqual(["b"]);
  });
});

describe("alarms that have rung", () => {
  beforeEach(() => {
    phone.rungAlarms.set("one", "open item");
    phone.rungAlarms.set("two", "done item");
  });

  it("go on until their item is no longer open", async () => {
    await endAlarms(new Set(["open item"]));
    expect([...phone.rungAlarms.keys()]).toEqual(["one"]);
  });

  it("are left alone when the next alarms are set", async () => {
    await setAlarms([planned("a", 5)]);
    expect(phone.rungAlarms.size).toBe(2);
  });

  it("all end when nobody is signed in", async () => {
    await endAlarms(new Set());
    expect(phone.rungAlarms.size).toBe(0);
  });
});

describe("items ticked on the lock screen", () => {
  it("are done, and forgotten once saved", async () => {
    phone.ticks.add("a");
    const change = vi.fn(async () => true);
    await saveTicks(new Set(["a", "b"]), change);
    expect(change.mock.calls).toEqual([
      [{ type: "item.patch", id: "a", patch: { status: "completed" } }],
    ]);
    expect(await tickedItems()).toEqual([]);
  });

  it("wait for the next time when one can't be saved", async () => {
    phone.ticks.add("a").add("b");
    await saveTicks(new Set(["a", "b"]), async (m) => "id" in m && m.id === "b");
    expect(await tickedItems()).toEqual(["a"]);
  });

  it("are left as they are when already done or gone", async () => {
    phone.ticks.add("a");
    const change = vi.fn(async () => true);
    await saveTicks(new Set(), change);
    expect(change).not.toHaveBeenCalled();
    expect(await tickedItems()).toEqual([]);
  });

  it("are heard of while the app is open, until it stops listening", () => {
    const heard = vi.fn();
    const stop = onTick(heard);
    phone.listeners.forEach((listener) => listener());
    stop();
    phone.listeners.forEach((listener) => listener());
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe("notifications next to alarms", () => {
  const alarm = planned("own time", 60);
  const earlier = planned("an hour before", 0);

  it("leave out the one at the moment an alarm rings, and keep earlier ones", () => {
    expect(notificationsFor([earlier, alarm], [alarm], new Set([alarmId(alarm)]))).toEqual([
      earlier,
    ]);
  });

  it("stand in for an alarm that isn't set, once and in order", () => {
    expect(notificationsFor([earlier], [alarm], new Set())).toEqual([earlier, alarm]);
    expect(notificationsFor([earlier, alarm], [alarm], new Set())).toEqual([earlier, alarm]);
  });

  it("stay within what an iPhone keeps", () => {
    const many = Array.from({ length: 64 }, (_, i) => planned(`r${i}`, i + 100));
    const shown = notificationsFor(many, [alarm], new Set());
    expect(shown).toHaveLength(64);
    expect(shown[0]).toBe(alarm);
  });
});
