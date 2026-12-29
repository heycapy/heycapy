import { beforeEach, expect, it, vi } from "vitest";
import { FOLLOW_UP } from "@/reminders/constants";
import { endFollowUps, phoneReminders } from "@/reminders/notifier";

const scheduled = vi.hoisted(() => new Set<string>());
vi.mock("expo-notifications", () => ({
  AndroidImportance: {},
  IosAuthorizationStatus: {},
  SchedulableTriggerInputTypes: {},
  setNotificationHandler: () => undefined,
  getAllScheduledNotificationsAsync: async () =>
    [...scheduled].map((identifier) => ({ identifier, content: { title: "a", body: null } })),
  cancelScheduledNotificationAsync: async (id: string) => void scheduled.delete(id),
}));

beforeEach(() => {
  scheduled.clear();
  for (const id of [`${FOLLOW_UP}open`, `${FOLLOW_UP}done`, "reminder:old:1"]) scheduled.add(id);
});

it("a follow-up is taken back once its item is no longer open", async () => {
  await endFollowUps(new Set(["open"]));
  expect([...scheduled]).toEqual([`${FOLLOW_UP}open`, "reminder:old:1"]);
});

it("follow-ups are left alone when the next reminders are set", async () => {
  await phoneReminders.show([]);
  expect([...scheduled]).toEqual([`${FOLLOW_UP}open`, `${FOLLOW_UP}done`]);
});

it("all are taken back when nobody is signed in", async () => {
  await endFollowUps(new Set());
  expect([...scheduled]).toEqual(["reminder:old:1"]);
});
