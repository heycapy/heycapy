import { parseItemsRules } from "../rules/parse";
import type { RecurringConfig } from "../rules/schemas";
import { deadlineValue } from "../time/editor";
import { localDateString, localDateToDate } from "../time/zoned";
import { resolveDeadline } from "./deadline";
import { nextOccurrenceDate, withAnchor } from "./occurrence";

// What new items in the bucket repeat on until something else is picked
export function usualRepeat(itemsRules: string | null | undefined): RecurringConfig | null {
  const frequency = parseItemsRules(itemsRules).defaultRepeat;
  return frequency ? { enabled: true, frequency, interval: 1, endDate: null } : null;
}

type Dated = { deadline: string; recurring: RecurringConfig | null };

// A birthday is often picked in a year that has passed, and the item is about the next one
export function onComingDate(
  { deadline, recurring }: Dated,
  itemsRules: string | null | undefined,
  zone: string,
  now: Date
): Dated {
  const date = deadline ? resolveDeadline(deadline, zone).deadline : null;
  const today = localDateToDate(localDateString(now, zone), zone);
  if (!date || !recurring?.enabled || date >= today || !usualRepeat(itemsRules)) {
    return { deadline, recurring };
  }
  const anchored = withAnchor(recurring, date, zone);
  const beforeToday = new Date(today.getTime() - 1);
  const next = nextOccurrenceDate(date, anchored, zone, beforeToday);
  return next
    ? { deadline: deadlineValue(next, zone), recurring: anchored }
    : { deadline, recurring };
}
