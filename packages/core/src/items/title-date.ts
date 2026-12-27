import * as chrono from "chrono-node/en";
import {
  TITLE_DATE_AMBIGUOUS_WORDS,
  TITLE_DATE_FROM_NOW,
  TITLE_DATE_LEAD_WORDS,
  TITLE_DATE_MORNING,
  TITLE_DATE_MORNING_HOUR,
  TITLE_DATE_TIME_WORDS,
} from "./constants";
import {
  browserTimezone,
  buildDeadline,
  deadlineDate,
  defaultTimeFor,
  moveClock,
} from "../time/editor";

export type TitleDate = {
  start: number;
  end: number;
  title: string;
  deadline: string;
};

function isDate(result: chrono.ParsedResult): boolean {
  const { start } = result;
  if (TITLE_DATE_AMBIGUOUS_WORDS.includes(result.text.toLowerCase())) return false;
  // A month on its own ("march on washington") isn't a date to set
  const onlyMonth =
    start.isCertain("month") &&
    !start.isCertain("day") &&
    !start.isCertain("weekday") &&
    !start.isCertain("hour");
  return !onlyMonth;
}

function withLeadWord(title: string, start: number): number {
  const before = title.slice(0, start).match(/(\S+)\s+$/);
  return before && TITLE_DATE_LEAD_WORDS.includes(before[1].toLowerCase())
    ? start - before[0].length
    : start;
}

function toDeadline(result: chrono.ParsedResult, now: Date): string {
  const date = result.start.date();
  if (result.start.isCertain("hour")) return date.toISOString();
  if (TITLE_DATE_MORNING.test(result.text)) {
    date.setHours(TITLE_DATE_MORNING_HOUR, 0, 0, 0);
    return date.toISOString();
  }
  if (TITLE_DATE_TIME_WORDS.test(result.text)) return date.toISOString();
  const day = deadlineDate(date.toISOString());
  const time = defaultTimeFor(day, now);
  return buildDeadline(day, time.hour, time.min, time.ampm);
}

// "5pm EST" is that moment, whichever clock the item is on
const namesItsClock = ({ start }: chrono.ParsedResult) =>
  start.isCertain("timezoneOffset") && !start.tags().has(TITLE_DATE_FROM_NOW);

// The library only reads dates on this device's clock, so for an item on another one it is told the
// time over there, and the answer is moved back
export function findTitleDate(
  title: string,
  now = new Date(),
  timezone = browserTimezone()
): TitleDate | null {
  const here = browserTimezone();
  const nowThere = new Date(moveClock(now.toISOString(), timezone, here));
  const result = chrono.casual.parse(title, nowThere, { forwardDate: true }).find((r) => isDate(r));
  if (!result) return null;
  const start = withLeadWord(title, result.index);
  const end = result.index + result.text.length;
  const rest = `${title.slice(0, start)} ${title.slice(end)}`
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
  if (!rest) return null;
  const read = toDeadline(result, nowThere);
  const deadline = namesItsClock(result) ? read : moveClock(read, here, timezone);
  return { start, end, title: rest, deadline };
}
