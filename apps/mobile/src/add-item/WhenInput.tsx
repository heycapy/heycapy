import { useState } from "react";
import { Keyboard, Platform, StyleSheet, View } from "react-native";
import { dateShortcuts } from "@heycapy/core/items/edit-draft";
import { browserTimezone, deadlineDate } from "@heycapy/core/time/editor";
import { Chip } from "@/components/Chip";
import { SPACE } from "@/theme/constants";
import { Picker, type PickerMode } from "./Picker";
import {
  allDay,
  asDate,
  dayText,
  timeText,
  withDate,
  withDay,
  withSomeTime,
  withTime,
  type TimeRule,
  type When,
} from "./when";

type WhenInputProps = {
  label: string;
  value: When;
  time: TimeRule;
  shortcuts?: boolean;
  // The clock it is read on, the phone's own when left out
  zone?: string;
  onChange: (when: When) => void;
};

export function WhenInput({
  label,
  value,
  time,
  shortcuts = false,
  zone = browserTimezone(),
  onChange,
}: WhenInputProps) {
  const [open, setOpen] = useState<PickerMode | null>(null);
  const day = value ? deadlineDate(value, zone) : "";
  const timed = value.includes("T");

  const today = () => deadlineDate(new Date().toISOString(), zone);

  function toggle(mode: PickerMode) {
    Keyboard.dismiss();
    if (open === mode) return setOpen(null);
    // The iPhone's picker shows a value from the start and says nothing when that one is tapped
    if (mode === "date" && !value && Platform.OS === "ios") {
      onChange(withDay(value, today(), time, zone, new Date()));
    }
    if (mode === "time" && !timed) onChange(withSomeTime(value, zone, new Date()));
    setOpen(mode);
  }

  function pick(date: Date) {
    onChange(
      open === "time" ? withTime(value, date, zone) : withDate(value, date, time, zone, new Date())
    );
  }

  function set(next: When) {
    setOpen(null);
    onChange(next);
  }

  return (
    <View style={styles.input}>
      <View style={styles.chips}>
        {shortcuts &&
          dateShortcuts(new Date(), zone).map((shortcut) => (
            <Chip
              key={shortcut.label}
              role="radio"
              label={shortcut.label}
              selected={shortcut.value === day}
              onPress={() => set(withDay(value, shortcut.value, time, zone, new Date()))}
            />
          ))}
        <Chip
          label={value ? dayText(value, zone) : "pick a date"}
          accessibilityLabel={
            value ? `${label} date, ${dayText(value, zone)}` : `${label}, pick a date`
          }
          selected={open === "date"}
          onPress={() => toggle("date")}
        />
        {value !== "" && time !== "never" && (
          <Chip
            label={timed ? timeText(value, zone) : "add a time"}
            accessibilityLabel={
              timed ? `${label} time, ${timeText(value, zone)}` : `${label}, add a time`
            }
            selected={open === "time"}
            onPress={() => toggle("time")}
          />
        )}
        {timed && time === "optional" && (
          <Chip label="all day" onPress={() => set(allDay(value, zone))} />
        )}
        {value !== "" && (
          <Chip label="clear" accessibilityLabel={`clear ${label}`} onPress={() => set("")} />
        )}
      </View>
      {open && (
        <Picker
          key={open}
          mode={open}
          value={asDate(value || today(), zone)}
          onPick={pick}
          onClose={() => setOpen(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { gap: SPACE.small },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.small },
});
