import { MONDAY_FIRST, WEEKDAY_NAMES } from "@heycapy/core/time/constants";
import { MONTH_NAMES } from "./constants";

// "YYYY-MM" and "YYYY-MM-DD", the way a due date is kept
export type Month = string;
type Day = string;

const DAYS_IN_WEEK = 7;
const partsOf = (date: string) => date.split("-").map(Number);
const two = (n: number) => String(n).padStart(2, "0");

export const monthOf = (day: Day): Month => day.slice(0, 7);

export function moveMonth(month: Month, by: number): Month {
  const [year = 0, number = 1] = partsOf(month);
  const moved = new Date(Date.UTC(year, number - 1 + by, 1));
  return `${moved.getUTCFullYear()}-${two(moved.getUTCMonth() + 1)}`;
}

// Weeks from Monday, with null where another month's days would be
export function weeksOf(month: Month): (Day | null)[][] {
  const [year = 0, number = 1] = partsOf(month);
  const before = MONDAY_FIRST.indexOf(new Date(Date.UTC(year, number - 1, 1)).getUTCDay());
  const count = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((before + count) / DAYS_IN_WEEK) * 7 }, (_, i) => {
    const day = i - before + 1;
    return day >= 1 && day <= count ? `${month}-${two(day)}` : null;
  });
  return Array.from({ length: cells.length / DAYS_IN_WEEK }, (_, week) =>
    cells.slice(week * DAYS_IN_WEEK, (week + 1) * DAYS_IN_WEEK)
  );
}

export const dayNumber = (day: Day): number => partsOf(day)[2] ?? 1;

export function weekdayOf(day: Day): number {
  const [year = 0, month = 1, number = 1] = partsOf(day);
  return new Date(Date.UTC(year, month - 1, number)).getUTCDay();
}

export function monthName(month: Month): string {
  const [year, number = 1] = partsOf(month);
  return `${MONTH_NAMES[number - 1] ?? ""} ${year}`;
}

// "dec"
export const shortMonth = (day: Day): string =>
  (MONTH_NAMES[Number(day.slice(5, 7)) - 1] ?? "").slice(0, 3);

// "wed 30 december 2026"
export const spokenDay = (day: Day): string =>
  `${WEEKDAY_NAMES[weekdayOf(day)] ?? ""} ${dayNumber(day)} ${monthName(monthOf(day))}`;
