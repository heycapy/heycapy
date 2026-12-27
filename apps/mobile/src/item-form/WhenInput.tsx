import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, Switch, View } from "react-native";
import { dateShortcuts } from "@heycapy/core/items/edit-draft";
import { browserTimezone, deadlineDate } from "@heycapy/core/time/editor";
import { ChoiceRow } from "@/components/ChoiceRow";
import { Segments } from "@/components/Segments";
import { Text } from "@/components/Text";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { Calendar } from "./Calendar";
import { Picker } from "./Picker";
import {
  allDay,
  asDate,
  timeText,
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
  const [clockOpen, setClockOpen] = useState(false);
  const day = value ? deadlineDate(value, zone) : "";
  const timed = value.includes("T");
  const setDay = (picked: string) => onChange(withDay(value, picked, time, zone, new Date()));

  function openClock(open: boolean) {
    Keyboard.dismiss();
    setClockOpen(open);
  }

  return (
    <View style={styles.input}>
      {shortcuts && (
        <Segments
          label={`${label}, soon`}
          options={dateShortcuts(new Date(), zone)}
          isSelected={(shortcut) => shortcut === day}
          onPress={setDay}
        />
      )}
      <Calendar value={day} today={deadlineDate(new Date().toISOString(), zone)} onPick={setDay} />
      {value !== "" && time !== "never" && (
        <View style={styles.time}>
          <Text style={styles.name}>time</Text>
          {timed && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${label} time, ${timeText(value, zone)}`}
              accessibilityState={{ expanded: clockOpen }}
              onPress={() => openClock(!clockOpen)}
              style={({ pressed }) => [styles.clock, pressed && styles.pressed]}
            >
              <Text color="primary">{timeText(value, zone)}</Text>
            </Pressable>
          )}
          {time === "optional" && (
            <Switch
              accessibilityLabel={`${label} at a time`}
              value={timed}
              onValueChange={(on) => {
                onChange(on ? withSomeTime(value, zone, new Date()) : allDay(value, zone));
                openClock(on);
              }}
              trackColor={{ true: COLORS.primary, false: COLORS.muted }}
              thumbColor={COLORS.foreground}
            />
          )}
        </View>
      )}
      {timed && clockOpen && (
        <Picker
          value={asDate(value, zone)}
          onPick={(picked) => onChange(withTime(value, picked, zone))}
          onClose={() => setClockOpen(false)}
        />
      )}
      {value !== "" && (
        <ChoiceRow
          role="button"
          label="no date"
          onPress={() => {
            setClockOpen(false);
            onChange("");
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { gap: SPACE.small },
  time: {
    minHeight: CONTROL_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.medium,
    paddingHorizontal: 4,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  name: { flex: 1 },
  clock: { minHeight: CONTROL_HEIGHT, justifyContent: "center" },
  pressed: { opacity: 0.6 },
});
