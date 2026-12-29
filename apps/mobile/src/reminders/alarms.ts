import { requireOptionalNativeModule } from "expo";
import type { PlannedReminder } from "@heycapy/core/reminders/plan";
import { v5 } from "uuid";
import { ALARM_IDS, type AlarmPermission } from "./constants";
import { createScheduler } from "./scheduler";

type AlarmsModule = {
  permission(): Promise<AlarmPermission>;
  ask(): Promise<AlarmPermission>;
  scheduled(): Promise<string[]>;
  schedule(id: string, title: string, at: number): Promise<boolean>;
  cancel(id: string): Promise<void>;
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
  schedule: async ({ id, title, at }) => {
    await alarms?.schedule(id, title, at.getTime());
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
