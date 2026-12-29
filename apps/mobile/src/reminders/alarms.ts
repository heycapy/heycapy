import { requireOptionalNativeModule } from "expo";
import type { PlannedReminder } from "@heycapy/core/reminders/plan";
import { v5 } from "uuid";
import { ALARM_IDS, type AlarmPermission } from "./constants";
import { createScheduler } from "./scheduler";

type AlarmsModule = {
  permission(): Promise<AlarmPermission>;
  ask(): Promise<AlarmPermission>;
  scheduled(): Promise<string[]>;
  rung(): Promise<{ id: string; itemId: string }[]>;
  schedule(id: string, itemId: string, title: string, at: number): Promise<boolean>;
  cancel(id: string): Promise<void>;
  ticked(): Promise<string[]>;
  clearTick(itemId: string): Promise<void>;
  addListener(event: "onTick", listener: () => void): { remove(): void };
};

// Only in a build of our own for an iPhone
const alarms = requireOptionalNativeModule<AlarmsModule>("Alarms");

export const alarmPermission = async () => alarms?.permission() ?? "unsupported";
export const askForAlarms = async () => alarms?.ask() ?? "unsupported";

// The phone only gives back an alarm's id, so a new title makes a new one
export const alarmId = ({ id, title }: PlannedReminder) => v5(`${id}:${title}`, ALARM_IDS);

const phoneAlarms = createScheduler<{ id: string }>({
  scheduled: async () => ((await alarms?.scheduled()) ?? []).map((id) => ({ id })),
  isCurrent: () => true,
  schedule: async ({ id, itemId, title, at }) => {
    await alarms?.schedule(id, itemId, title, at.getTime());
  },
  cancel: async (id) => {
    await alarms?.cancel(id);
  },
});

// Answers with the ids of the alarms that will ring
export async function setAlarms(plan: PlannedReminder[]): Promise<Set<string>> {
  await phoneAlarms.show(plan.map((alarm) => ({ ...alarm, id: alarmId(alarm) })));
  return new Set(await alarms?.scheduled());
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
