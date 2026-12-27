import { StyleSheet, View } from "react-native";
import { WEEKDAY_NAMES } from "@heycapy/core/time/constants";
import { browserTimezone, deadlineDate } from "@heycapy/core/time/editor";
import { Strip } from "@/components/Strip";
import { ToolButton } from "@/components/ToolButton";
import { SPACE } from "@/theme/constants";
import { clockText } from "./clock-time";
import { dayNumber, monthOf, shortMonth, spokenDay, weekdayOf } from "./month";
import { allDay, minutesOf, nextDays, timesFor, withDay, withMinutes, type When } from "./when";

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
  const days = nextDays(now, zone);
  const [today = ""] = days;

  return (
    <View style={styles.rows}>
      <View style={styles.row}>
        <Strip
          label="day"
          items={(picked && !days.includes(picked) ? [picked, ...days] : days).map((day) => {
            const near = NEAR[days.indexOf(day)];
            const month = monthOf(day) === monthOf(today) ? "" : ` ${shortMonth(day)}`;
            return {
              key: day,
              label: near ?? `${dayNumber(day)}${month}`,
              over: near ? undefined : WEEKDAY_NAMES[weekdayOf(day)],
              spoken: near ? undefined : spokenDay(day),
              selected: day === picked,
              onPress: () =>
                onChange(day === picked ? "" : withDay(value, day, "optional", zone, now)),
            };
          })}
        />
        <ToolButton
          icon="calendar"
          label="another day"
          open={open === "calendar"}
          onPress={() => onOpen("calendar")}
        />
      </View>
      <View style={styles.row}>
        <Strip
          label={zone === browserTimezone() ? "time" : "time on their clock"}
          items={timesFor(value, zone, now).map((minutes) => ({
            key: String(minutes),
            label: clockText(minutes),
            selected: minutes === time,
            onPress: () =>
              onChange(
                minutes === time ? allDay(value, zone) : withMinutes(value, minutes, zone, now)
              ),
          }))}
        />
        <ToolButton
          icon="clock"
          label="another time"
          open={open === "clock"}
          onPress={() => onOpen("clock")}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { gap: SPACE.small },
  row: { flexDirection: "row", gap: SPACE.small },
});
