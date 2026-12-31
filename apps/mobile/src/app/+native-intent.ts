import { readAlarmLink } from "@/reminders/alarm-link";
import { readWidgetLink } from "@/widget/widget-link";

// The links of an alarm and of the widget are no screens of their own: useLinkTap opens them
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string {
  if (!readAlarmLink(path) && !readWidgetLink(path)) return path;
  return initial ? "/" : "";
}
