import { deadlineDate } from "@heycapy/core/time/editor";
import type { MenuChoice } from "@/components/Menu";
import { DAY_CHOICES } from "./constants";
import {
  allDay,
  clockText,
  dayAfter,
  dayName,
  minutesOf,
  todayIn,
  timesFor,
  withDay,
  withMinutes,
  type When,
} from "./when";

type WhenMenuContext = {
  value: When;
  zone: string;
  now: Date;
  onPick: (when: When) => void;
  // Opens the phone's own picker
  onCustom: () => void;
};

const CUSTOM = "custom…";

export function dayMenu({ value, zone, now, onPick, onCustom }: WhenMenuContext): MenuChoice[] {
  const picked = value ? deadlineDate(value, zone) : "";
  const choices = DAY_CHOICES.map(({ label, days }) => {
    const day = dayAfter(todayIn(now, zone), days);
    const name = dayName(day, zone, now);
    return {
      label: name === label ? label : `${label} · ${name}`,
      picked: day === picked,
      onPick: () => onPick(withDay(value, day, "optional", zone, now)),
    };
  });
  const none = { label: "no date", picked: value === "", onPick: () => onPick("") };
  return withCustom([none, ...choices], onCustom);
}

export function timeMenu({ value, zone, now, onPick, onCustom }: WhenMenuContext): MenuChoice[] {
  const time = minutesOf(value, zone);
  const choices = timesFor(value, zone, now).map((minutes) => ({
    label: clockText(minutes),
    picked: minutes === time,
    onPick: () => onPick(withMinutes(value, minutes, zone, now)),
  }));
  const none = {
    label: "no time",
    picked: time === null,
    onPick: () => onPick(value && allDay(value, zone)),
  };
  return withCustom([none, ...choices], onCustom);
}

// Ticked for whatever the choices before it don't say
const withCustom = (choices: MenuChoice[], onPick: () => void): MenuChoice[] => [
  ...choices,
  { label: CUSTOM, picked: !choices.some((choice) => choice.picked), onPick },
];
