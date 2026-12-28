import { dueClock, dueDate } from "@heycapy/core/items/due-label";
import { daysFromToday } from "@heycapy/core/items/relative-day";

// "6:49 pm", "tomorrow 6:49 pm"
export function remindText(at: Date, now: Date): string {
  const days = daysFromToday(at, now);
  const day = days === 0 ? "" : days === 1 ? "tomorrow " : `${dueDate(at)} `;
  return `${day}${dueClock(at)}`;
}
