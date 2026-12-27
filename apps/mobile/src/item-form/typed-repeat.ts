import { WEEKDAY_NAMES, WEEKEND, WORK_WEEK } from "@heycapy/core/time/constants";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { WEEKDAYS } from "./constants";

const FREQUENCY = { day: "daily", week: "weekly", month: "monthly", year: "yearly" } as const;
// Only after "every", as "weekly report" and "monthly rent" are names more often than repeats
const EVERY =
  /\bevery\s+(?:(\d{1,3}|other)\s+)?(?:(day|week|month|year)s?|(weekday|weekend)s?|(sun|mon|tue|wed|thu|fri|sat)(?:day|sday|nesday|rsday|urday)?s?)\b/i;

export type TypedRepeat = {
  config: RecurringConfig;
  // The title without it
  title: string;
  // The same with "friday" left in for "every fri", for the date to be read from
  dated: string;
};

export function findTitleRepeat(title: string): TypedRepeat | null {
  const match = EVERY.exec(title);
  if (!match) return null;
  const [words, count, unit, group, weekday] = match;
  const interval = count === undefined ? 1 : count.toLowerCase() === "other" ? 2 : Number(count);
  const plain = { enabled: true, interval, endDate: null } as const;
  const without = (kept: string) =>
    `${title.slice(0, match.index)}${kept}${title.slice(match.index + words.length)}`
      .replace(/\s+/g, " ")
      .trim();
  const rest = without("");
  if (!rest || interval < 1) return null;

  if (weekday) {
    const day = WEEKDAY_NAMES.findIndex((name) => name === weekday.toLowerCase());
    const config: RecurringConfig = { ...plain, frequency: "weekly", weekdays: [day] };
    return { config, title: rest, dated: without(WEEKDAYS[day] ?? weekday) };
  }
  if (group) {
    const weekdays = group.toLowerCase() === "weekday" ? WORK_WEEK : WEEKEND;
    return { config: { ...plain, frequency: "weekly", weekdays }, title: rest, dated: rest };
  }
  const frequency = Object.entries(FREQUENCY).find(([name]) => name === unit?.toLowerCase())?.[1];
  return frequency ? { config: { ...plain, frequency }, title: rest, dated: rest } : null;
}
