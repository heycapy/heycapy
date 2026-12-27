import { StyleSheet, View } from "react-native";
import { browserTimezone, deadlineDate } from "@heycapy/core/time/editor";
import { ToolMenu } from "@/components/ToolButton";
import { TOOL_PADDING } from "@/theme/constants";
import { clockText, dayName, minutesOf, type When } from "./when";
import { dayMenu, timeMenu } from "./when-menus";

export type WhenPanel = "calendar" | "clock";

type WhenToolsProps = {
  value: When;
  // The clock it is read on
  zone: string;
  open: WhenPanel | null;
  onOpen: (panel: WhenPanel) => void;
  onChange: (when: When) => void;
};

export function WhenTools({ value, zone, open, onOpen, onChange }: WhenToolsProps) {
  const now = new Date();
  const time = minutesOf(value, zone);
  const day = value ? dayName(deadlineDate(value, zone), zone, now) : "no date";
  const clock = time === null ? "no time" : clockText(time);

  const menu = (panel: WhenPanel) => ({
    value,
    zone,
    now,
    onPick: (when: When) => {
      onChange(when);
      if (open) onOpen(open);
    },
    onCustom: () => {
      if (open !== panel) onOpen(panel);
    },
  });

  return (
    <View style={styles.row}>
      <ToolMenu
        icon="calendar"
        label={`day, ${day}`}
        text={day}
        set={value !== ""}
        open={open === "calendar"}
        choices={dayMenu(menu("calendar"))}
      />
      <ToolMenu
        icon="clock"
        label={`${zone === browserTimezone() ? "time" : "time on their clock"}, ${clock}`}
        text={clock}
        set={time !== null}
        open={open === "clock"}
        choices={timeMenu(menu("clock"))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: TOOL_PADDING, marginHorizontal: -TOOL_PADDING },
});
