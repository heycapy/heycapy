import { LAST_DAY_OF_MONTH } from "@heycapy/core/items/constants";
import { describeRepeat } from "@heycapy/core/items/repeat-label";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { WEEKDAY_NAMES, WORK_WEEK } from "@heycapy/core/time/constants";
import { dayNumber, shortMonth, weekdayOf } from "./month";

export type RepeatChoice = { label: string; config: RecurringConfig };

const every = (
  frequency: RecurringConfig["frequency"],
  on: Pick<RecurringConfig, "weekdays" | "anchorDay"> = {}
): RecurringConfig => ({ enabled: true, frequency, interval: 1, endDate: null, ...on });

function ordinal(n: number): string {
  const teen = n > 10 && n < 14;
  return `${n}${(!teen && ["th", "st", "nd", "rd"][n % 10]) || "th"}`;
}

const inMonth = (date: number) =>
  date === LAST_DAY_OF_MONTH ? "on the last day" : `on the ${ordinal(date)}`;

// `day` is the due date, which says when a week, month or year repeats. An item moved off its own
// day, like the 31st in February, is offered both
export function repeatChoices(day: string, value: RecurringConfig | null): RepeatChoice[] {
  const date = dayNumber(day);
  const dated = (frequency: "monthly" | "yearly", label: (n: number) => string) => {
    const own = value?.frequency === frequency ? value.anchorDay : undefined;
    const choices: RepeatChoice[] = [{ label: label(date), config: every(frequency) }];
    if (own !== undefined && own !== date) {
      choices.push({ label: label(own), config: every(frequency, { anchorDay: own }) });
    }
    return choices;
  };
  return [
    { label: "every day", config: every("daily") },
    { label: "every weekday", config: every("weekly", { weekdays: WORK_WEEK }) },
    { label: `every ${WEEKDAY_NAMES[weekdayOf(day)]}`, config: every("weekly") },
    ...dated("monthly", (n) => `monthly ${inMonth(n)}`),
    ...dated("yearly", (n) => `every ${n} ${shortMonth(day)}`),
  ];
}

// The days a repeat falls on, with the due date's own where it names none
function daysOf(config: RecurringConfig, day: string): string {
  if (config.frequency === "daily") return "";
  if (config.frequency !== "weekly") return String(config.anchorDay ?? dayNumber(day));
  const days = config.weekdays?.length ? config.weekdays : [weekdayOf(day)];
  return [...new Set(days)].sort().join();
}

// An interval or an end is more than a choice says, so those are custom
export const isChoice = ({ config }: RepeatChoice, value: RecurringConfig, day: string): boolean =>
  value.frequency === config.frequency &&
  value.interval === config.interval &&
  !value.endDate &&
  daysOf(value, day) === daysOf(config, day);

export const isCustom = (value: RecurringConfig, day: string): boolean =>
  !repeatChoices(day, value).some((choice) => isChoice(choice, value, day));

// "every 2 weeks on wed", with its end when it has one
export function repeatName(value: RecurringConfig): string {
  const { endDate } = value;
  if (!endDate) return describeRepeat(value);
  const end = `${dayNumber(endDate)} ${shortMonth(endDate)} ${endDate.slice(0, 4)}`;
  return `${describeRepeat(value)} until ${end}`;
}
