import { useReminders } from "@/reminders/RemindersProvider";
import type { Draft } from "./draft";

// The phone asks whether alarms are fine at the first one that would ring on it
export function useUrgentSwitch(yours: boolean, onChange: (changed: Partial<Draft>) => void) {
  const { alarms, allowAlarms } = useReminders();
  return (urgent: boolean) => {
    onChange({ urgent });
    if (urgent && yours && alarms === "unasked") void allowAlarms();
  };
}
