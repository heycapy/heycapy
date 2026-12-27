import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { browserTimezone } from "@heycapy/core/time/editor";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { dayText, timeText, type TimeRule, type When } from "./when";
import { WhenInput } from "./WhenInput";

type DateFieldProps = {
  label: string;
  value: When;
  time: Exclude<TimeRule, "optional">;
  // What it says without a date
  empty?: string;
  onChange: (when: When) => void;
};

// The calendar stays folded until it is needed
export function DateField({ label, value, time, empty = "pick a date", onChange }: DateFieldProps) {
  const { radius } = useLookParts();
  const [open, setOpen] = useState(false);
  const zone = browserTimezone();
  const shown = value
    ? [dayText(value, zone), value.includes("T") && timeText(value, zone)].filter(Boolean).join(" ")
    : empty;

  return (
    <View style={styles.field}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${shown}`}
        accessibilityState={{ expanded: open }}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(!open);
        }}
        style={({ pressed }) => [styles.box, { borderRadius: radius }, pressed && styles.pressed]}
      >
        <Text color={value ? "foreground" : "mutedForeground"} style={styles.shown}>
          {shown}
        </Text>
        <Icon name="calendar" color={open ? "primary" : "mutedForeground"} />
      </Pressable>
      {open && (
        <WhenInput
          label={label}
          value={value}
          time={time}
          onChange={(when) => {
            onChange(when);
            if (time === "never" || !when) setOpen(false);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: SPACE.small },
  box: {
    minHeight: CONTROL_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACE.medium,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.muted,
  },
  shown: { flex: 1 },
  pressed: { opacity: 0.6 },
});
