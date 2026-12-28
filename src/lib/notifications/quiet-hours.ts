import { parseClock } from "@heycapy/core/time/zoned";

export function quietHoursError(from: string | null, to: string | null): string | null {
  if (from === null && to === null) return null;
  if (from === null || to === null || parseClock(from) === null || parseClock(to) === null) {
    return "quiet hours need a start and an end time";
  }
  if (parseClock(from) === parseClock(to)) return "start and end can't be the same time";
  return null;
}
