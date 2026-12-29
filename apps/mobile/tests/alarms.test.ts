import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlannedReminder } from "@heycapy/core/reminders/plan";
import { alarmId, alarmPermission, askForAlarms, setAlarms } from "@/reminders/alarms";
import { notificationsFor } from "@/reminders/notifications";

const phone = vi.hoisted(() => {
  const set = new Map<string, { title: string; at: number }>();
  const state = { room: Infinity };
  return {
    set,
    state,
    permission: async () => "unasked",
    ask: async () => "allowed",
    scheduled: async () => [...set.keys()],
    schedule: async (id: string, title: string, at: number) => {
      if (set.size >= state.room) return false;
      set.set(id, { title, at });
      return true;
    },
    cancel: async (id: string) => void set.delete(id),
  };
});
vi.mock("expo", () => ({ requireOptionalNativeModule: () => phone }));
beforeEach(() => {
  phone.set.clear();
  phone.state.room = Infinity;
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const planned = (id: string, inMins: number, title = id): PlannedReminder => ({
  id,
  title,
  body: "home",
  bucketId: 1,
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
