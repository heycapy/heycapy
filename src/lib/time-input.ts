import {
  DAY_MINUTES,
  QUICK_TIME_AFTER_MINUTES,
  TIME_STEP_MINUTES,
} from "@/components/ui/constants";

// Accepts "9 am", "2:30 pm", "14:00", "1430", "9", returns "HH:MM", "" for empty, null if unreadable
export function parseTimeInput(str: string): string | null {
  const s = str.trim().toLowerCase().replace(/\s+/g, " ").replace(/:$/, "");
  if (!s) return "";
  const pad = (n: number) => String(n).padStart(2, "0");

  const withColon = s.match(/^(\d{1,2}):(\d{2}) ?(am|pm|a|p)?$/);
  if (withColon) {
    let h = parseInt(withColon[1] ?? "", 10);
    const m = parseInt(withColon[2] ?? "", 10);
    const mer = withColon[3]?.[0];
    if (h > 23 || m > 59 || (mer && (h < 1 || h > 12))) return null;
    if (mer === "p" && h < 12) h += 12;
    if (mer === "a" && h === 12) h = 0;
    return `${pad(h)}:${pad(m)}`;
  }

  const withMer = s.match(/^(\d{1,2}) ?(am|pm|a|p)$/);
  if (withMer) {
    let h = parseInt(withMer[1] ?? "", 10);
    const mer = withMer[2]?.[0];
    if (h < 1 || h > 12) return null;
    if (mer === "p" && h < 12) h += 12;
    if (mer === "a" && h === 12) h = 0;
    return `${pad(h)}:00`;
  }

  if (/^\d{4}$/.test(s)) {
    const h = parseInt(s.slice(0, 2), 10);
    const m = parseInt(s.slice(2), 10);
    return h > 23 || m > 59 ? null : `${pad(h)}:${pad(m)}`;
  }

  if (/^\d{1,2}$/.test(s)) {
    const h = parseInt(s, 10);
    return h > 23 ? null : `${pad(h)}:00`;
  }

  return null;
}

// While typing, digits fall into hh:mm, and one that can't be part of a time is not taken.
// Two that can't be an hour mean the first one was the hour
export function formatTypedTime(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length >= 2 && Number(digits.slice(0, 2)) > 23) digits = `0${digits}`;
  if (digits.length > 2 && Number(digits[2]) > 5) digits = digits.slice(0, 2);
  if (digits.length < 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
}

// minutes after midnight
export function timeSlots(selected: number | null): number[] {
  const slots = Array.from(
    { length: DAY_MINUTES / TIME_STEP_MINUTES },
    (_, i) => i * TIME_STEP_MINUTES
  );
  if (selected === null || slots.includes(selected)) return slots;
  return [...slots, selected].sort((a, b) => a - b);
}

export function nextSlot(now: number): number {
  return ((Math.floor(now / TIME_STEP_MINUTES) + 1) * TIME_STEP_MINUTES) % DAY_MINUTES;
}

// the next slot and a little later, none past midnight
export function quickTimes(now: number): number[] {
  const first = nextSlot(now);
  return QUICK_TIME_AFTER_MINUTES.map((after) => first + after).filter(
    (minutes) => minutes < DAY_MINUTES
  );
}
