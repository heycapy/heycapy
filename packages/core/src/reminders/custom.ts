import { MAX_REMINDER_OFFSET_MINS, REMINDER_UNITS } from "./constants";

// An all-day item's reminders count back from its reminder time on that day, not from midnight
export function describeReminder(mins: number, allDay: boolean): string {
  if (mins === 0) return allDay ? "on the day" : "at time";
  const unit = REMINDER_UNITS.find((u) => mins % u.mins === 0) ?? REMINDER_UNITS[3];
  const n = mins / unit.mins;
  const plural = n === 1 || unit.name === "min" ? "" : "s";
  return `${n} ${unit.name}${plural} before`;
}

// Furthest from the deadline first, the order they go out in
export const withReminder = (reminders: number[], mins: number): number[] =>
  [...new Set([...reminders, mins])].sort((a, b) => b - a);

type CustomReminder = { ok: true; mins: number } | { ok: false; error: string };

export function customReminder(amount: string, unitMins: number): CustomReminder {
  const n = parseInt(amount, 10);
  if (!Number.isFinite(n) || n < 1) return { ok: false, error: "enter a number" };
  const mins = n * unitMins;
  if (mins > MAX_REMINDER_OFFSET_MINS) {
    return { ok: false, error: `up to ${MAX_REMINDER_OFFSET_MINS / (24 * 60)} days before` };
  }
  return { ok: true, mins };
}
