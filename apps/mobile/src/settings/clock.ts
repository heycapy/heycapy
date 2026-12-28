import { parseClock } from "@heycapy/core/time/zoned";
import { clockText } from "@/item-form/when";

const pad = (value: number) => String(value).padStart(2, "0");

// Settings keep a time of day as "HH:MM", the phone's wheel works with a date
export const clockOf = (date: Date): string => `${pad(date.getHours())}:${pad(date.getMinutes())}`;
export function dateOf(clock: string): Date {
  const mins = parseClock(clock) ?? 0;
  return new Date(2000, 0, 1, Math.floor(mins / 60), mins % 60);
}
export const clockName = (clock: string): string => clockText(parseClock(clock) ?? 0);
