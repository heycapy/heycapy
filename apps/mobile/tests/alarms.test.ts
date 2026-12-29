import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlannedReminder } from "@heycapy/core/reminders/plan";
import { saveTicks } from "@/reminders/alarm-ticks";
import {
  alarmPermission,
  askForAlarms,
  clearAlarms,
  endAlarms,
  onTick,
  setAlarms,
  tickedItems,
} from "@/reminders/alarms";
import { readAlarmLink } from "@/reminders/alarm-link";
import { notificationsFor } from "@/reminders/notifications";

const phone = vi.hoisted(() => {
  type Alarm = { id: string; title: string; at: number };
  const set = new Map<string, Alarm>();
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
    schedule: async (alarm: Alarm) => {
      if (set.size >= state.room) return false;
      set.set(alarm.id, alarm);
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
const DARK = { background: "#26211d", text: "#d6c7a9", soft: "#bda675" };
const SET = { colors: DARK, followUp: true };
const titles = () => [...phone.set.values()].map(({ title }) => title);

describe("alarms on the phone", () => {
  it("asks the phone", async () => {
    expect(await alarmPermission()).toBe("unasked");
    expect(await askForAlarms()).toBe("allowed");
  });

  it("are set at the item's time, under an id the phone accepts", async () => {
    const alarm = planned("a", 5);
    expect([...(await setAlarms([alarm], SET))]).toEqual(["a"]);
    expect([...phone.set.values()]).toEqual([
      {
        id: expect.stringMatching(UUID),
        itemId: "item a",
        bucketId: 1,
        title: "a",
        at: alarm.at.getTime(),
        followUp: true,
        ...DARK,
      },
    ]);
  });

  it("follow a new title and an item that is gone", async () => {
    const [a, b] = [planned("a", 5), planned("b", 6)];
    await setAlarms([a, b], SET);
    await setAlarms([{ ...a, title: "renamed" }], SET);
    expect(titles()).toEqual(["renamed"]);
    expect((await setAlarms([], SET)).size).toBe(0);
  });

  it("are set again for another theme, bucket or follow-up, and left alone otherwise", async () => {
    const alarm = planned("a", 5);
    const ids = async (...set: Parameters<typeof setAlarms>) => {
      await setAlarms(...set);
      return [...phone.set.keys()];
    };
    const first = await ids([alarm], SET);
    expect(await ids([{ ...alarm }], { ...SET })).toEqual(first);
    const light = await ids([alarm], { ...SET, colors: { ...DARK, background: "#fbf1c7" } });
    expect(light).toHaveLength(1);
    expect(light).not.toEqual(first);
    expect(await ids([alarm], { ...SET, followUp: false })).not.toEqual(first);
    expect(await ids([{ ...alarm, bucketId: 2 }], SET)).not.toEqual(first);
  });

  it("are only those the phone had room for", async () => {
    phone.state.room = 1;
    const alarms = [planned("a", 5), planned("b", 6)];
    const ringing = await setAlarms(alarms, SET);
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
    await setAlarms([planned("a", 5)], SET);
    expect(phone.rungAlarms.size).toBe(2);
  });

  it("all end when nobody is signed in", async () => {
    await setAlarms([planned("a", 5)], SET);
    await clearAlarms();
    expect(phone.rungAlarms.size + phone.set.size).toBe(0);
  });
});

describe("the link of an alarm's card", () => {
  it("names the item and its bucket", () => {
    expect(readAlarmLink("heycapy://alarm?bucket=12&item=01a2c2a1-d5b7-7197")).toEqual({
      bucket: "12",
      item: "01a2c2a1-d5b7-7197",
    });
  });

  it("is not any other link", () => {
    for (const url of ["heycapy://", "heycapy:///edit?item=a", "heycapy://alarm?bucket=x&item=a"]) {
      expect(readAlarmLink(url)).toBeNull();
    }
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
    expect(notificationsFor([earlier, alarm], [alarm], new Set([alarm.id]))).toEqual([earlier]);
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
