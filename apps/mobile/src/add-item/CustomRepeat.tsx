import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { LAST_DAY_OF_MONTH, RECURRING_FREQUENCIES } from "@heycapy/core/items/constants";
import { toggleRepeatDay } from "@heycapy/core/items/repeat";
import { describeRepeat } from "@heycapy/core/items/repeat-label";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { MONDAY_FIRST, WEEKDAY_NAMES } from "@heycapy/core/time/constants";
import { Chip } from "@/components/Chip";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import { SPACE } from "@/theme/constants";
import { REPEAT_INTERVAL_DIGITS } from "./constants";
import { FormRow } from "./FormRow";
import { WhenInput } from "./WhenInput";

type CustomRepeatProps = {
  value: RecurringConfig;
  onChange: (value: RecurringConfig) => void;
};

export function CustomRepeat({ value, onChange }: CustomRepeatProps) {
  const [interval, setInterval] = useState(String(value.interval));
  const lastDay = value.anchorDay === LAST_DAY_OF_MONTH;

  function changeInterval(typed: string) {
    const digits = typed.replace(/\D/g, "");
    setInterval(digits);
    if (Number(digits) > 0) onChange({ ...value, interval: Number(digits) });
  }

  return (
    <View style={styles.custom}>
      <View style={styles.chips}>
        <Text color="mutedForeground">every</Text>
        <TextField
          label="how many"
          value={interval}
          onChangeText={changeInterval}
          onBlur={() => setInterval(String(value.interval))}
          keyboardType="number-pad"
          maxLength={REPEAT_INTERVAL_DIGITS}
          selectTextOnFocus
          style={styles.interval}
        />
        {RECURRING_FREQUENCIES.map(({ value: frequency, label }) => (
          <Chip
            key={frequency}
            role="radio"
            label={label}
            selected={value.frequency === frequency}
            onPress={() =>
              onChange({ ...value, frequency, weekdays: undefined, anchorDay: undefined })
            }
          />
        ))}
      </View>
      {value.frequency === "weekly" && (
        <View style={styles.chips}>
          {MONDAY_FIRST.map((day) => (
            <Chip
              key={day}
              role="checkbox"
              label={WEEKDAY_NAMES[day] ?? ""}
              selected={value.weekdays?.includes(day) ?? false}
              onPress={() => onChange(toggleRepeatDay(value, day))}
            />
          ))}
        </View>
      )}
      {value.frequency === "monthly" && (
        <View accessibilityRole="radiogroup" style={styles.chips}>
          <Chip
            role="radio"
            label="same day"
            selected={!lastDay}
            onPress={() => onChange({ ...value, anchorDay: undefined })}
          />
          <Chip
            role="radio"
            label="last day"
            selected={lastDay}
            onPress={() => onChange({ ...value, anchorDay: LAST_DAY_OF_MONTH })}
          />
        </View>
      )}
      <Text size="small" color="mutedForeground">
        ↺ {describeRepeat(value)}
        {value.frequency === "weekly" && !value.weekdays && " · on the due date's day"}
      </Text>
      <FormRow label="ends" hint="optional">
        <WhenInput
          label="ends"
          value={value.endDate ?? ""}
          time="never"
          onChange={(day) => onChange({ ...value, endDate: day || null })}
        />
      </FormRow>
    </View>
  );
}

const styles = StyleSheet.create({
  custom: { gap: SPACE.medium },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACE.small },
  interval: { width: 64, textAlign: "center", paddingHorizontal: SPACE.small },
});
