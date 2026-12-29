import { readAlarmLink } from "@/reminders/alarm-link";

// An alarm's link is no screen of its own: useAlarmTap opens its item
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string {
  if (!readAlarmLink(path)) return path;
  return initial ? "/" : "";
}
