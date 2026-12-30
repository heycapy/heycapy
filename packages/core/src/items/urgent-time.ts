import { ALL_DAY_REMINDER_MINS } from "../reminders/constants";
import { buildDeadline, deadlineDate, toH12 } from "../time/editor";
import { localDateString, parseClock, toLocal } from "../time/zoned";

// Minutes since midnight
type Minutes = number;

export const LAST_MINUTE = 24 * 60 - 1;

export type UrgentContext = {
  zone: string;
  // When the bucket's all-day items remind
  notifyAt: string;
  now: Date;
};

type Timed = {
  // "" for none, "YYYY-MM-DD" for a whole day, else the exact moment
  deadline: string;
  urgent: boolean;
  // The time urgent brought along, null when it has none of its own
  urgentTime: Minutes | null;
};

const hasTime = (deadline: string) => deadline.includes("T");

function minutesOf(moment: Date, zone: string): Minutes {
  const { hour, minute } = toLocal(moment, zone);
  return hour * 60 + minute;
}

// When all-day items ring, or the next full hour once that is over today
function ringingTime(day: string, { zone, notifyAt, now }: UrgentContext): Minutes {
  const usual = parseClock(notifyAt) ?? ALL_DAY_REMINDER_MINS;
  const current = minutesOf(now, zone);
  if (day !== localDateString(now, zone) || usual > current) return usual;
  return Math.min((Math.floor(current / 60) + 1) * 60, LAST_MINUTE);
}

function filled<T extends Timed>(item: T, context: UrgentContext): T {
  const day = deadlineDate(item.deadline, context.zone);
  const time = ringingTime(day, context);
  const { hour, ampm } = toH12(Math.floor(time / 60));
  const min = String(time % 60).padStart(2, "0");
  return {
    ...item,
    deadline: buildDeadline(day, hour, min, ampm, context.zone),
    urgentTime: time,
  };
}

export function withoutUrgentTime(
  deadline: string,
  urgentTime: Minutes | null,
  zone: string
): string {
  const ours = hasTime(deadline) && minutesOf(new Date(deadline), zone) === urgentTime;
  return ours ? deadlineDate(deadline, zone) : deadline;
}

// An alarm needs a time to ring at, so urgent brings one along and takes only that one off again
export function withUrgentTime<T extends Timed>(
  before: Timed,
  after: T,
  context: UrgentContext
): T {
  const { zone, now } = context;
  const { deadline, urgentTime } = after;
  if (!after.urgent) {
    if (urgentTime === null) return after;
    return { ...after, deadline: withoutUrgentTime(deadline, urgentTime, zone), urgentTime: null };
  }
  if (deadline === "") return after;
  if (hasTime(deadline)) {
    const ours = urgentTime !== null && minutesOf(new Date(deadline), zone) === urgentTime;
    const over = new Date(deadline) <= now;
    return ours && over && deadline !== before.deadline ? filled(after, context) : after;
  }
  // One saved without a time stays that way until urgent is turned on again
  const kept = before.urgent && before.deadline !== "" && !hasTime(before.deadline);
  return kept ? after : filled(after, context);
}
