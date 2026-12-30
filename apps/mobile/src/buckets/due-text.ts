import type { DueLabel } from "@heycapy/core/items/due-label";

type Where = {
  allDay: boolean;
  // In the today list, where only what sets an item apart is said
  inToday: boolean;
};

export function roomyDue({ tone, state, short, full }: DueLabel, { allDay, inToday }: Where) {
  if (tone === "today") {
    if (allDay) return inToday ? "" : state;
    return inToday ? full : `${state}, ${full}`;
  }
  const daysLate = tone === "late" && state !== "late";
  return inToday && daysLate ? state : `${state} · ${short}`;
}

// Next to the title there is room for a word or two
export function compactDue({ tone, state, short }: DueLabel, { allDay, inToday }: Where): string {
  if (tone === "today") {
    if (allDay) return inToday ? "" : state;
    return inToday ? short : `${state} ${short}`;
  }
  return tone === "late" || tone === "closed" || state === "tomorrow" ? state : short;
}
