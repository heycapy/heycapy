import { MONTH_NAMES } from "./constants";

// "YYYY-MM-DD", the way a due date is kept
type Day = string;

const partsOf = (date: string) => date.split("-").map(Number);

export const dayNumber = (day: Day): number => partsOf(day)[2] ?? 1;

export function weekdayOf(day: Day): number {
  const [year = 0, month = 1, number = 1] = partsOf(day);
  return new Date(Date.UTC(year, month - 1, number)).getUTCDay();
}

// "dec"
export const shortMonth = (day: Day): string =>
  (MONTH_NAMES[Number(day.slice(5, 7)) - 1] ?? "").slice(0, 3);
