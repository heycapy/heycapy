import { pickDate, pickTime, timeOf } from "@heycapy/core/items/edit-draft";
import { dueClock, dueDate } from "@heycapy/core/items/due-label";
import { LAST_MINUTE } from "@heycapy/core/items/urgent-time";
import { WEEKDAY_NAMES, WEEKDAY_SHORT_NAMES } from "@heycapy/core/time/constants";
import { deadlineDate, timeOfDeadline, toH12 } from "@heycapy/core/time/editor";
import { addLocalDays, localDateString, localDateToDate, toLocal } from "@heycapy/core/time/zoned";
import { DAY_CHOICES, MORNING, TIME_CHOICES } from "./constants";
import { dayNumber, shortMonth, weekdayOf } from "@heycapy/core/time/day";

// Minutes since midnight
export type Minutes = number;
// "" for none, "YYYY-MM-DD" for a whole day, else the exact moment
export type When = string;
// Whether a time can be set with the date, has to be, or can't
export type TimeRule = "optional" | "required" | "never";

// What the clock and calendar in `zone` show, as a date that reads the same on this phone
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
  if (!when) return rule === "required" ? pickTime(day, MORNING, zone) : day;
  const time = timeOf(when, zone, timeOfDeadline(when, zone));
  return pickDate({ deadline: when, recurring: null }, day, time, zone, now).deadline;
}

export function minutesOf(when: When, zone: string): Minutes | null {
  if (!when.includes("T")) return null;
  const { hour, minute } = toLocal(new Date(when), zone);
  return hour * 60 + minute;
}

const minutesNow = (now: Date, zone: string): Minutes => minutesOf(now.toISOString(), zone) ?? 0;

// Without a day it is the next time the clock shows it
export function withMinutes(when: When, time: Minutes, zone: string, now: Date): When {
  const today = todayIn(now, zone);
  const next = time > minutesNow(now, zone) ? today : dayAfter(today, 1);
  const day = when ? deadlineDate(when, zone) : next;
  const { hour, ampm } = toH12(Math.floor(time / 60));
  return pickTime(day, { hour, min: String(time % 60).padStart(2, "0"), ampm }, zone);
}

export const todayIn = (now: Date, zone: string): string => localDateString(now, zone);

// "YYYY-MM-DD" that many days on
export const dayAfter = (day: string, days: number): string =>
  localDateString(addLocalDays(localDateToDate(day, "UTC"), days, "UTC"), "UTC");

// On today's date, a time that is over is no choice
export function timesFor(when: When, zone: string, now: Date): Minutes[] {
  const isToday = when !== "" && deadlineDate(when, zone) === todayIn(now, zone);
  return TIME_CHOICES.filter((time) => !isToday || time > minutesNow(now, zone));
}

// Where the clock starts from without a time, never one that is already over
export const firstTime = (when: When, zone: string, now: Date): Minutes =>
  timesFor(when, zone, now)[0] ?? Math.min(minutesNow(now, zone) + 60, LAST_MINUTE);

export const allDay = (when: When, zone: string): When => deadlineDate(when, zone);

export function dayText(when: When, zone: string): string {
  const at = asDate(when, zone);
  return `${WEEKDAY_SHORT_NAMES[at.getDay()] ?? ""} ${dueDate(at)}`.trim();
}

// "today", "wed 30 dec", with the year once the month could be either one's
export function dayName(day: string, zone: string, now: Date): string {
  const today = todayIn(now, zone);
  const near = DAY_CHOICES.find(({ days }) => days < 2 && dayAfter(today, days) === day);
  if (near) return near.label;
  const year = day < today || day > dayAfter(today, 300) ? ` ${day.slice(0, 4)}` : "";
  return `${WEEKDAY_NAMES[weekdayOf(day)] ?? ""} ${dayNumber(day)} ${shortMonth(day)}${year}`;
}

// "6 pm", "7:45 am"
export const clockText = (time: Minutes): string =>
  dueClock(new Date(2000, 0, 1, Math.floor(time / 60), time % 60)).replace(":00", "");

export const timeText = (when: When, zone: string): string => dueClock(asDate(when, zone));

// "London" for "Europe/London"
export const cityOf = (zone: string): string =>
  (zone.split("/").pop() ?? zone).replaceAll("_", " ");
