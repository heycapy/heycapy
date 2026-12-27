import { dueClock } from "@heycapy/core/items/due-label";

// Minutes since midnight
export type Minutes = number;

export const HALF_DAY = 12 * 60;
const DAY = 2 * HALF_DAY;
export const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const QUARTERS = [0, 15, 30, 45];

export const isPm = (time: Minutes): boolean => time >= HALF_DAY;
export const hourOf = (time: Minutes): number => Math.floor(time / 60) % 12 || 12;

export const withHour = (time: Minutes, hour: number): Minutes =>
  (isPm(time) ? HALF_DAY : 0) + (hour % 12) * 60 + (time % 60);
export const withMinute = (time: Minutes, minute: number): Minutes => time - (time % 60) + minute;
export const withPm = (time: Minutes, pm: boolean): Minutes =>
  (time % HALF_DAY) + (pm ? HALF_DAY : 0);
export const moved = (time: Minutes, by: number): Minutes => (time + by + DAY) % DAY;

// "6 pm", "7:45 am"
export const clockText = (time: Minutes): string =>
  dueClock(new Date(2000, 0, 1, Math.floor(time / 60), time % 60)).replace(":00", "");
