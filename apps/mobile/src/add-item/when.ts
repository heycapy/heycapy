import { pickDate, pickTime, timeOf } from "@heycapy/core/items/edit-draft";
import { dueClock, dueDate } from "@heycapy/core/items/due-label";
import { WEEKDAY_SHORT_NAMES } from "@heycapy/core/time/constants";
import {
  browserTimezone,
  deadlineDate,
  defaultTimeFor,
  timeOfDeadline,
  toH12,
} from "@heycapy/core/time/editor";
import { localDateString, toLocal } from "@heycapy/core/time/zoned";
import { MORNING } from "./constants";

// "" for none, "YYYY-MM-DD" for a whole day, else the exact moment
export type When = string;
// Whether a time can be set with the date, has to be, or can't
export type TimeRule = "optional" | "required" | "never";

// What the clock and calendar in `zone` show, as a date the phone's own pickers show the same
export function asDate(when: When, zone: string): Date {
  if (when.includes("T")) {
    const { year, month, day, hour, minute } = toLocal(new Date(when), zone);
    return new Date(year, month - 1, day, hour, minute);
  }
  const [year = 0, month = 1, day = 1] = when.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function withDay(when: When, day: string, rule: TimeRule, zone: string, now: Date): When {
  if (rule === "never") return day;
  if (!when && rule === "required") return pickTime(day, MORNING, zone);
  const time = timeOf(when, zone, timeOfDeadline(when, zone));
  return pickDate({ deadline: when, recurring: null }, day, time, zone, now).deadline;
}

// `date` is what a picker gave back, so it is read as the phone shows it
export const withDate = (when: When, date: Date, rule: TimeRule, zone: string, now: Date) =>
  withDay(when, localDateString(date, browserTimezone()), rule, zone, now);

export function withTime(when: When, time: Date, zone: string): When {
  const { hour, ampm } = toH12(time.getHours());
  const min = String(time.getMinutes()).padStart(2, "0");
  return pickTime(when, { hour, min, ampm }, zone);
}

// The time an all-day date starts from when a time is added to it
export function withSomeTime(when: When, zone: string, now: Date): When {
  const time = defaultTimeFor(deadlineDate(when, zone), now, zone);
  return pickTime(when, time.hour ? time : MORNING, zone);
}

export const allDay = (when: When, zone: string): When => deadlineDate(when, zone);

export function dayText(when: When, zone: string): string {
  const at = asDate(when, zone);
  return `${WEEKDAY_SHORT_NAMES[at.getDay()] ?? ""} ${dueDate(at)}`.trim();
}

export const timeText = (when: When, zone: string): string => dueClock(asDate(when, zone));

// "London" for "Europe/London"
export const cityOf = (zone: string): string =>
  (zone.split("/").pop() ?? zone).replaceAll("_", " ");
