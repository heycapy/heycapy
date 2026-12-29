import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlannedReminder } from "@heycapy/core/reminders/plan";
import { saveChoice, savedChoice } from "@/reminders/choice-store";
import { REMINDERS_STORAGE_KEY } from "@/reminders/constants";
import { createScheduler, sameText, type Scheduled } from "@/reminders/scheduler";

const saved = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => void saved.set(key, value),
  },
}));
beforeEach(() => saved.clear());

const reminder = (id: string, title = id, inMs = 60_000): PlannedReminder => ({
  id,
  title,
  body: "home",
  bucketId: 1,
  itemId: id,
  at: new Date(Date.now() + inMs),
});

function phone() {
  const scheduled = new Map<string, Scheduled>();
  const calls: string[] = [];
  let failing = false;
  const scheduler = createScheduler({
    scheduled: async () => {
      if (failing) throw new Error("no answer");
      return [...scheduled.values()];
    },
    isCurrent: sameText,
    schedule: async ({ id, title, body }) => {
      calls.push(`+${id}`);
      scheduled.set(id, { id, title, body });
    },
    cancel: async (id) => {
      calls.push(`-${id}`);
      scheduled.delete(id);
    },
  });
  return { scheduler, scheduled, calls, setFailing: (value: boolean) => void (failing = value) };
}

describe("what the phone has scheduled", () => {
  it("follows the plan and leaves the ones that are already right alone", async () => {
    const { scheduler, calls } = phone();
    await scheduler.show([reminder("a"), reminder("b"), reminder("c")]);
    calls.length = 0;
    await scheduler.show([reminder("a"), reminder("b", "renamed"), reminder("d")]);
    expect(calls).toEqual(["-b", "-c", "+b", "+d"]);
  });

  it("is only the latest of several plans made at once", async () => {
    const { scheduler, scheduled, calls } = phone();
    await Promise.all([
      scheduler.show([reminder("a")]),
      scheduler.show([reminder("b")]),
      scheduler.show([reminder("c")]),
    ]);
    expect([...scheduled.keys()]).toEqual(["c"]);
    expect(calls).not.toContain("+b");
  });

  it("is nothing once cleared, also while a plan is still being set up", async () => {
    const { scheduler, scheduled } = phone();
    void scheduler.show([reminder("a"), reminder("b")]);
    await scheduler.show([]);
    expect(scheduled.size).toBe(0);
  });

  it("skips a time that has just passed", async () => {
    const { scheduler, calls } = phone();
    await scheduler.show([reminder("past", "past", -1), reminder("next")]);
    expect(calls).toEqual(["+next"]);
  });

  it("works again after the phone failed to answer", async () => {
    const { scheduler, scheduled, setFailing } = phone();
    setFailing(true);
    await expect(scheduler.show([reminder("a")])).rejects.toThrow("no answer");
    setFailing(false);
    await scheduler.show([reminder("a")]);
    expect([...scheduled.keys()]).toEqual(["a"]);
  });
});

it("keeps whether reminders are on, undefined until picked", () => {
  expect(savedChoice()).toBeUndefined();
  saveChoice("off");
  expect(savedChoice()).toBe("off");
  saveChoice("on");
  expect(savedChoice()).toBe("on");
  saved.set(REMINDERS_STORAGE_KEY, "maybe");
  expect(savedChoice()).toBeUndefined();
});
