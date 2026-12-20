import { toH12, type Ampm } from "@heycapy/core/time/editor";
import {
  HASH_TIMES,
  HASH_TYPED_TIME,
  HASH_WEEKDAYS,
  HASH_WEEKDAY_MIN_QUERY,
  HASH_WEEKEND,
  HASH_WHEN,
} from "./constants";

export type HashToken = { start: number; end: number; query: string };

export type HashDetail = { id: string; name: string; required: boolean; set: boolean };

export type HashOption =
  | { kind: "when"; label: string; date: string }
  | { kind: "time"; label: string; time: string }
  | { kind: "detail"; id: string; name: string; required: boolean; set: boolean };

export type HashContext = {
  now: Date;
  date: string;
  details: HashDetail[];
};

const pad = (n: number) => String(n).padStart(2, "0");
const dayString = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const squash = (text: string) => text.replace(/\s+/g, "").toLowerCase();

// A # that starts a word, up to the cursor; a # inside a word and text typed through an IME stay literal
export function findHashToken(text: string, caret: number, composing = false): HashToken | null {
  if (composing) return null;
  const match = /(?:^|\s)#([^\s#]*)$/.exec(text.slice(0, caret));
  if (!match) return null;
  const query = match[1] ?? "";
  return { start: caret - query.length - 1, end: caret, query };
}

export function hashTimeValue(time: string): { hour: string; min: string; ampm: Ampm } {
  const [hour = 0, minute = 0] = time.split(":").map(Number);
  return { ...toH12(hour), min: pad(minute) };
}

function timeLabel(hour: number, minute: number): string {
  const { hour: h, ampm } = toH12(hour);
  return `${h}${minute ? `:${pad(minute)}` : ""} ${ampm}`;
}

function typedHours(hour: number, ampm: string | undefined): number[] {
  if (ampm) return hour >= 1 && hour <= 12 ? [(hour % 12) + (ampm === "pm" ? 12 : 0)] : [];
  if (hour === 0 || (hour > 12 && hour <= 23)) return [hour];
  if (hour >= 1 && hour <= 12) return [(hour % 12) + 12, hour % 12];
  return [];
}

function typedTimes(query: string): { label: string; time: string }[] {
  const match = HASH_TYPED_TIME.exec(query);
  if (!match) return [];
  const minute = match[2] ? Number(match[2]) : 0;
  if (minute > 59) return [];
  return typedHours(Number(match[1]), match[3]).map((hour) => ({
    label: timeLabel(hour, minute),
    time: `${pad(hour)}:${pad(minute)}`,
  }));
}

function nextWeekday(now: Date, weekday: number): string {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  while (day.getDay() !== weekday) day.setDate(day.getDate() + 1);
  return dayString(day);
}

// Days, then times, then the details, each narrowed by what was typed after the #
export function hashOptions(query: string, { now, date, details }: HashContext): HashOption[] {
  const q = squash(query);
  const matches = (label: string) => squash(label).startsWith(q);
  const options: HashOption[] = [];

  for (const { id, days } of HASH_WHEN) {
    if (!matches(id)) continue;
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
    options.push({ kind: "when", label: id, date: dayString(day) });
  }
  if (matches(HASH_WEEKEND.id)) {
    options.push({
      kind: "when",
      label: HASH_WEEKEND.id,
      date: nextWeekday(now, HASH_WEEKEND.weekday),
    });
  }
  if (q.length >= HASH_WEEKDAY_MIN_QUERY) {
    HASH_WEEKDAYS.forEach((name, weekday) => {
      if (matches(name))
        options.push({ kind: "when", label: name, date: nextWeekday(now, weekday) });
    });
  }

  const nowTime = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const today = dayString(now);
  const times: { label: string; time: string }[] = HASH_TIMES.map(({ label, hour }) => ({
    label,
    time: `${pad(hour)}:00`,
  }))
    .filter(({ time }) => date !== today || time > nowTime)
    .filter(({ label }) => matches(label));
  for (const typed of typedTimes(q)) {
    if (!times.some(({ time }) => time === typed.time)) times.push(typed);
  }
  for (const { label, time } of times) options.push({ kind: "time", label, time });

  for (const { id, name, required, set } of details) {
    if (matches(name)) options.push({ kind: "detail", id, name, required, set });
  }
  return options;
}

// What the phone strip offers: required fields first, then days until one is set and times after
// it, then the other unset fields
export function stripOptions(options: HashOption[], hasDate: boolean): HashOption[] {
  const unset = options.filter((o) => o.kind === "detail" && !o.set);
  const required = unset.filter((o) => o.kind === "detail" && o.required);
  const rest = unset.filter((o) => o.kind === "detail" && !o.required);
  const slots = options.filter((o) => o.kind === (hasDate ? "time" : "when"));
  return [...required, ...slots, ...rest];
}
