import { requireOptionalNativeModule } from "expo";
import type { PlannedReminder } from "@heycapy/core/reminders/plan";
import { v5 } from "uuid";
import { ALARM_IDS, type AlarmPermission } from "./constants";
import { createScheduler } from "./scheduler";

// What a snoozed alarm's card on the lock screen is drawn in
export type CardColors = { background: string; text: string; soft: string };

type AlarmOptions = {
  colors: CardColors;
  // Whether a notification comes later when it is stopped and its item stays open
  followUp: boolean;
};

type NewAlarm = CardColors & {
  followUp: boolean;
  id: string;
  itemId: string;
  bucketId: number;
  title: string;
  at: number;
};

type AlarmsModule = {
  permission(): Promise<AlarmPermission>;
  ask(): Promise<AlarmPermission>;
  scheduled(): Promise<string[]>;
  rung(): Promise<{ id: string; itemId: string }[]>;
  schedule(alarm: NewAlarm): Promise<boolean>;
  cancel(id: string): Promise<void>;
  ticked(): Promise<string[]>;
  clearTick(itemId: string): Promise<void>;
  addListener(event: "onTick", listener: () => void): { remove(): void };
};

// Only in a build of our own for an iPhone
const alarms = requireOptionalNativeModule<AlarmsModule>("Alarms");

export const alarmPermission = async () => alarms?.permission() ?? "unsupported";
export const askForAlarms = async () => alarms?.ask() ?? "unsupported";

type PlannedAlarm = PlannedReminder & AlarmOptions;

// The phone only gives back an alarm's id, so whatever else changes makes a new one
const alarmId = ({ id, title, bucketId, colors, followUp }: PlannedAlarm) =>
  v5(JSON.stringify([id, title, bucketId, colors, followUp]), ALARM_IDS);

const phoneAlarms = createScheduler<{ id: string }, PlannedAlarm>({
  scheduled: async () => ((await alarms?.scheduled()) ?? []).map((id) => ({ id })),
  isCurrent: () => true,
  schedule: async ({ id, itemId, bucketId, title, at, colors, followUp }) => {
    await alarms?.schedule({ id, itemId, bucketId, title, at: at.getTime(), followUp, ...colors });
  },
  cancel: async (id) => {
    await alarms?.cancel(id);
  },
});

// Answers with the ids of the reminders in the plan that will ring
export async function setAlarms(
  plan: PlannedReminder[],
  options: AlarmOptions
): Promise<Set<string>> {
  const wanted = plan.map((reminder) => {
    const alarm = { ...reminder, ...options };
    return { reminder: reminder.id, alarm: { ...alarm, id: alarmId(alarm) } };
  });
  await phoneAlarms.show(wanted.map(({ alarm }) => alarm));
  const set = new Set(await alarms?.scheduled());
  return new Set(wanted.filter(({ alarm }) => set.has(alarm.id)).map(({ reminder }) => reminder));
}

export async function clearAlarms(): Promise<void> {
  await phoneAlarms.show([]);
  await endAlarms(new Set());
}

// One that is ringing or snoozed goes on until its item is done, moved or gone
export async function endAlarms(stillOpen: Set<string>): Promise<void> {
  for (const { id, itemId } of (await alarms?.rung()) ?? []) {
    if (!stillOpen.has(itemId)) await alarms?.cancel(id);
  }
}

// Items ticked on the lock screen that aren't saved yet
export const tickedItems = async () => (await alarms?.ticked()) ?? [];

export async function clearTick(itemId: string): Promise<void> {
  await alarms?.clearTick(itemId);
}

export function onTick(listener: () => void): () => void {
  const subscription = alarms?.addListener("onTick", listener);
  return () => subscription?.remove();
}
