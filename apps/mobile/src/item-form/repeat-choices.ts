import { LAST_DAY_OF_MONTH } from "@heycapy/core/items/constants";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { WEEKDAY_NAMES, WEEKEND, WORK_WEEK } from "@heycapy/core/time/constants";
import { MONTH_NAMES } from "./constants";
import { dayNumber, weekdayOf } from "./month";

export type RepeatChoice = { label: string; hint?: string; config: RecurringConfig };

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
  const month = MONTH_NAMES[Number(day.slice(5, 7)) - 1] ?? "";
  const dated = (frequency: "monthly" | "yearly", label: string, hint: (n: number) => string) => {
    const own = value?.frequency === frequency ? value.anchorDay : undefined;
    const choices: RepeatChoice[] = [{ label, hint: hint(date), config: every(frequency) }];
    if (own !== undefined && own !== date) {
      choices.push({ label, hint: hint(own), config: every(frequency, { anchorDay: own }) });
    }
    return choices;
  };
  return [
    { label: "every day", config: every("daily") },
    {
      label: "every weekday",
      hint: "mon to fri",
      config: every("weekly", { weekdays: WORK_WEEK }),
    },
    { label: "every weekend", hint: "sat and sun", config: every("weekly", { weekdays: WEEKEND }) },
    { label: "every week", hint: `on ${WEEKDAY_NAMES[weekdayOf(day)]}`, config: every("weekly") },
    ...dated("monthly", "every month", inMonth),
    ...dated("yearly", "every year", (n) => `on ${n} ${month}`),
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
