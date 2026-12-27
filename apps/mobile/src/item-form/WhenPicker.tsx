import { localDateString } from "@heycapy/core/time/zoned";
import { browserTimezone, deadlineDate } from "@heycapy/core/time/editor";
import { Picker, type PickerMode } from "./Picker";
import {
  asDate,
  firstTime,
  minutesOf,
  nextDays,
  withDay,
  withMinutes,
  type TimeRule,
  type When,
} from "./when";

type WhenPickerProps = {
  mode: PickerMode;
  value: When;
  zone: string;
  time: TimeRule;
  // The day it opens on without a date, today when left out
  firstDay?: string;
  onChange: (when: When) => void;
  onClose: () => void;
};

export function WhenPicker({
  mode,
  value,
  zone,
  time,
  firstDay,
  onChange,
  onClose,
}: WhenPickerProps) {
  const now = new Date();
  const [today = ""] = nextDays(now, zone);
  const empty = mode === "date" ? value === "" : minutesOf(value, zone) === null;
  const shown = !empty
    ? value
    : mode === "date"
      ? (firstDay ?? today)
      : withMinutes(value, firstTime(value, zone, now), zone, now);

  // It works on the phone's clock, so what it says there is what is meant in `zone`
  function pick(date: Date) {
    if (mode === "time") {
      return onChange(withMinutes(value, date.getHours() * 60 + date.getMinutes(), zone, now));
    }
    const day = localDateString(date, browserTimezone());
    if (!value || day !== deadlineDate(value, zone)) onChange(withDay(value, day, time, zone, now));
  }

  return (
    <Picker mode={mode} value={asDate(shown, zone)} empty={empty} onPick={pick} onClose={onClose} />
  );
}
