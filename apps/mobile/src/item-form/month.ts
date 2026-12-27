import { WEEKDAY_NAMES } from "@heycapy/core/time/constants";
import { MONTH_NAMES } from "./constants";

// "YYYY-MM" and "YYYY-MM-DD", the way a due date is kept
export type Month = string;
type Day = string;

const partsOf = (date: string) => date.split("-").map(Number);

export const monthOf = (day: Day): Month => day.slice(0, 7);

export const dayNumber = (day: Day): number => partsOf(day)[2] ?? 1;

export function weekdayOf(day: Day): number {
  const [year = 0, month = 1, number = 1] = partsOf(day);
  return new Date(Date.UTC(year, month - 1, number)).getUTCDay();
}

function monthName(month: Month): string {
  const [year, number = 1] = partsOf(month);
  return `${MONTH_NAMES[number - 1] ?? ""} ${year}`;
}

// "dec"
export const shortMonth = (day: Day): string =>
  (MONTH_NAMES[Number(day.slice(5, 7)) - 1] ?? "").slice(0, 3);

// "wed 30 december 2026"
export const spokenDay = (day: Day): string =>
  `${WEEKDAY_NAMES[weekdayOf(day)] ?? ""} ${dayNumber(day)} ${monthName(monthOf(day))}`;
