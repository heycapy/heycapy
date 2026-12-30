import type { SyncedItem } from "@heycapy/core/items/list";
import { deadlineDate, deadlineValue } from "@heycapy/core/time/editor";
import type { IconName } from "@/components/icons";
import { dayNumber, shortMonth, weekdayOf } from "@heycapy/core/time/day";
import {
  clockText,
  dayAfter,
  dayName,
  minutesOf,
  todayIn,
  withDay,
  withMinutes,
  type When,
} from "@/item-form/when";
import { EVENING, MONDAY } from "./constants";

export type MoveChoice = { icon: IconName; label: string; detail: string; when: When };

export const dueOf = ({ deadline, deadlineTimezone }: SyncedItem): When =>
  deadline ? deadlineValue(deadline, deadlineTimezone) : "";

const timeName = (when: When, zone: string): string => {
  const time = minutesOf(when, zone);
  return time === null ? "all day" : clockText(time);
};

// "tomorrow, 3 pm", "wed 30 dec" for a whole day
export function momentName(when: When, zone: string, now: Date): string {
  const day = dayName(deadlineDate(when, zone), zone, now);
  return minutesOf(when, zone) === null ? day : `${day}, ${timeName(when, zone)}`;
}

const isSame = (a: When, b: When, zone: string): boolean =>
  a !== "" &&
  deadlineDate(a, zone) === deadlineDate(b, zone) &&
  minutesOf(a, zone) === minutesOf(b, zone);

// The item's own day, or today when that is over
export const dayToKeep = (due: When, zone: string, now: Date): When => {
  const today = todayIn(now, zone);
  return due && deadlineDate(due, zone) < today ? withDay(due, today, "optional", zone, now) : due;
};

export const isOver = (when: When, zone: string, now: Date): boolean =>
  minutesOf(when, zone) !== null && new Date(when) <= now;

// Moments, never an amount like "1 hour": that could count from now or from the item's own time.
// A day keeps the time the item has. What is over or changes nothing is left out
export function moveChoices(due: When, zone: string, now: Date): MoveChoice[] {
  const today = todayIn(now, zone);
  const tomorrow = dayAfter(today, 1);
  const monday = dayAfter(tomorrow, (MONDAY - weekdayOf(tomorrow) + 7) % 7);
  const on = (day: string) => (due ? withDay(due, day, "optional", zone, now) : day);

  const evening = withMinutes(today, EVENING, zone, now);
  const choices: MoveChoice[] = [
    { icon: "sun", label: "tomorrow", detail: timeName(on(tomorrow), zone), when: on(tomorrow) },
  ];
  if (new Date(evening) > now) {
    choices.unshift({
      icon: "moon",
      label: "this evening",
      detail: timeName(evening, zone),
      when: evening,
    });
  }
  if (monday !== tomorrow) {
    const date = `${dayNumber(monday)} ${shortMonth(monday)}`;
    const when = on(monday);
    choices.push({
      icon: "arrow-right",
      label: "next monday",
      detail: `${date}, ${timeName(when, zone)}`,
      when,
    });
  }
  return choices.filter(({ when }) => !isSame(due, when, zone));
}
