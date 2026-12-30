import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { browserTimezone, deadlineDate } from "@heycapy/core/time/editor";
import { ToolButton, ToolMenu } from "@/components/ToolButton";
import { TOOL_PADDING } from "@/theme/constants";
import { clockText, dayName, minutesOf, type When } from "./when";
import { dayMenu, timeMenu } from "./when-menus";

export type WhenId = "calendar" | "clock";

type WhenToolsProps = PropsWithChildren<{
  value: When;
  // The clock it is read on
  zone: string;
  open: WhenId | null;
  // Closes it again when it is the open one
  onOpen: (panel: WhenId) => void;
  onChange: (when: When) => void;
}>;

// What is in it sits at the other end, so a tap on the time doesn't land on it
export function WhenTools({ value, zone, open, onOpen, onChange, children }: WhenToolsProps) {
  const now = new Date();
  const time = minutesOf(value, zone);
  const day = value ? dayName(deadlineDate(value, zone), zone, now) : "no date";
  const clock = time === null ? "no time" : clockText(time);

  const menu = (panel: WhenId) => ({
    value,
    zone,
    now,
    onPick: (when: When) => {
      onChange(when);
      if (open) onOpen(open);
    },
    onCustom: () => onOpen(panel),
  });

  const tools = [
    {
      id: "calendar",
      label: `day, ${day}`,
      text: day,
      set: value !== "",
      choices: () => dayMenu(menu("calendar")),
    },
    {
      id: "clock",
      label: `${zone === browserTimezone() ? "time" : "time on their clock"}, ${clock}`,
      text: clock,
      set: time !== null,
      choices: () => timeMenu(menu("clock")),
    },
  ] as const;

  return (
    <View style={styles.row}>
      <View style={styles.when}>
        {tools.map(({ id, label, text, set, choices }) =>
          open === id ? (
            <ToolButton
              key={id}
              icon={id}
              label={`${label}, hide the ${id}`}
              text={text}
              open
              onPress={() => onOpen(id)}
            />
          ) : (
            <ToolMenu key={id} icon={id} label={label} text={text} set={set} choices={choices()} />
          )
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", marginHorizontal: -TOOL_PADDING },
  when: { flexDirection: "row", flexShrink: 1 },
});
