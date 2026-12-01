import {
  ADD_DATE_LATE_TOMORROW,
  ADD_DATE_LEAD_MINUTES,
  ADD_DATE_TODAY_SLOTS,
  ADD_DATE_TOMORROW,
} from "@/constants";
import { buildDeadline, toH12 } from "@/lib/time";

export type AddDateChip = { id: string; label: string; deadline: string };

const pad = (n: number) => String(n).padStart(2, "0");
const day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function tomorrowDay(now = new Date()): string {
  return day(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
}

function at(date: Date, hour: number): string {
  const { hour: h12, ampm } = toH12(hour);
  return buildDeadline(day(date), h12, "00", ampm);
}

// The chips a person would reach for at this moment: what is left of today, else tomorrow
export function addDateChips(now = new Date()): AddDateChip[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const later: AddDateChip[] = ADD_DATE_TODAY_SLOTS.filter(
    (slot) =>
      new Date(today.getFullYear(), today.getMonth(), today.getDate(), slot.hour).getTime() -
        now.getTime() >=
      ADD_DATE_LEAD_MINUTES * 60_000
  ).map((slot) => ({ id: slot.id, label: slot.label, deadline: at(today, slot.hour) }));

  if (later.length > 0) {
    const { id, label, hour } = ADD_DATE_TOMORROW;
    return [...later, { id, label, deadline: at(tomorrow, hour) }];
  }
  return ADD_DATE_LATE_TOMORROW.map(({ id, label, hour }) => ({
    id,
    label,
    deadline: at(tomorrow, hour),
  }));
}
