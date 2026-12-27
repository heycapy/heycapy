import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { browserTimezone } from "@heycapy/core/time/editor";
import { IconButton } from "@/components/IconButton";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import type { PickerMode } from "./Picker";
import { dayText, timeText, type TimeRule, type When } from "./when";
import { WhenPicker } from "./WhenPicker";

type DateFieldProps = {
  label: string;
  value: When;
  time: Exclude<TimeRule, "optional">;
  // What it says without a date
  empty?: string;
  // The day it opens on without a date
  firstDay?: string;
  onChange: (when: When) => void;
};

export function DateField({
  label,
  value,
  time,
  empty = "pick a date",
  firstDay,
  onChange,
}: DateFieldProps) {
  const { radius } = useLookParts();
  const [open, setOpen] = useState<PickerMode | null>(null);
  const zone = browserTimezone();

  const box = (mode: PickerMode, shown: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${shown}`}
      accessibilityState={{ expanded: open === mode }}
      onPress={() => {
        Keyboard.dismiss();
        setOpen(open === mode ? null : mode);
      }}
      style={({ pressed }) => [
        styles.box,
        { borderRadius: radius },
        open === mode && styles.open,
        pressed && styles.pressed,
      ]}
    >
      <Text color={value ? "foreground" : "mutedForeground"}>{shown}</Text>
    </Pressable>
  );

  return (
    <View style={styles.field}>
      <View style={styles.boxes}>
        {box("date", value ? dayText(value, zone) : empty)}
        {value.includes("T") && box("time", timeText(value, zone))}
        {value !== "" && (
          <IconButton
            icon="close"
            label={`${label}, take the date off`}
            onPress={() => {
              setOpen(null);
              onChange("");
            }}
          />
        )}
      </View>
      {open && (
        <WhenPicker
          key={open}
          mode={open}
          value={value}
          zone={zone}
          time={time}
          firstDay={firstDay}
          onChange={onChange}
          onClose={() => setOpen(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: SPACE.small },
  boxes: { flexDirection: "row", gap: SPACE.small },
  box: {
    flex: 1,
    minHeight: CONTROL_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: SPACE.medium,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.muted,
  },
  open: { borderColor: COLORS.primary },
  pressed: { opacity: 0.6 },
});
