import { StyleSheet, View } from "react-native";
import { WEEKDAY_NAMES } from "@heycapy/core/time/constants";
import { browserTimezone, deadlineDate } from "@heycapy/core/time/editor";
import { Strip } from "@/components/Strip";
import { ToolButton } from "@/components/ToolButton";
import { TOOL_PADDING } from "@/theme/constants";
import { dayNumber, monthOf, shortMonth, spokenDay, weekdayOf } from "./month";
import {
  allDay,
  clockText,
  minutesOf,
  nextDays,
  timesFor,
  withDay,
  withMinutes,
  type When,
} from "./when";

export type WhenPanel = "calendar" | "clock";

type WhenRowsProps = {
  value: When;
  // The clock it is read on
  zone: string;
  open: WhenPanel | null;
  onOpen: (panel: WhenPanel) => void;
  onChange: (when: When) => void;
};

const NEAR = ["today", "tomorrow"];

// Tapping what is picked takes it off again
export function WhenRows({ value, zone, open, onOpen, onChange }: WhenRowsProps) {
  const now = new Date();
  const picked = value ? deadlineDate(value, zone) : "";
  const time = minutesOf(value, zone);
  const times = timesFor(value, zone, now);
  const days = nextDays(now, zone);
  const [today = ""] = days;

  // An open picker always shows something as picked, so it closes with what it was for
  function takeOff(left: When, panels: WhenPanel[]) {
    onChange(left);
    if (open && panels.includes(open)) onOpen(open);
  }

  return (
    <View>
      <View style={styles.row}>
        <ToolButton
          icon="calendar"
          label="calendar"
          open={open === "calendar"}
          onPress={() => onOpen("calendar")}
        />
        <Strip
          label="day"
          items={(picked && !days.includes(picked) ? [picked, ...days] : days).map((day) => {
            const near = NEAR[days.indexOf(day)];
            const month = monthOf(day) === monthOf(today) ? "" : ` ${shortMonth(day)}`;
            return {
              key: day,
              label: near ?? `${WEEKDAY_NAMES[weekdayOf(day)] ?? ""} ${dayNumber(day)}${month}`,
              spoken: near ? undefined : spokenDay(day),
              selected: day === picked,
              onPress: () =>
                day === picked
                  ? takeOff("", ["calendar", "clock"])
                  : onChange(withDay(value, day, "optional", zone, now)),
            };
          })}
        />
      </View>
      <View style={styles.row}>
        <ToolButton
          icon="clock"
          label={zone === browserTimezone() ? "clock" : "their clock"}
          // Late in the evening every time offered is over
          text={times.length === 0 ? "pick a time" : undefined}
          open={open === "clock"}
          onPress={() => onOpen("clock")}
        />
        <Strip
          label={zone === browserTimezone() ? "time" : "time on their clock"}
          items={times.map((minutes) => ({
            key: String(minutes),
            label: clockText(minutes),
            selected: minutes === time,
            onPress: () =>
              minutes === time
                ? takeOff(allDay(value, zone), ["clock"])
                : onChange(withMinutes(value, minutes, zone, now)),
          }))}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", marginLeft: -TOOL_PADDING } });
