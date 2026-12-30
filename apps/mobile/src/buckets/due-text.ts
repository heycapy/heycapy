import type { DueLabel } from "@heycapy/core/items/due-label";

export const roomyDue = ({ tone, state, short, full }: DueLabel): string =>
  tone === "today" ? `today, ${full}` : `${state} · ${short}`;

// Next to the title there is room for a word or two
export function compactDue({ tone, state, short }: DueLabel, allDay: boolean): string {
  if (tone === "today") return allDay ? state : `${state} ${short}`;
  return tone === "late" || tone === "closed" || state === "tomorrow" ? state : short;
}
