import { StyleSheet, View } from "react-native";
import { LAST_DAY_OF_MONTH, RECURRING_FREQUENCIES } from "@heycapy/core/items/constants";
import { toggleRepeatDay } from "@heycapy/core/items/repeat";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { MONDAY_FIRST, WEEKDAY_NAMES } from "@heycapy/core/time/constants";
import { Segments } from "@/components/Segments";
import { SPACE } from "@/theme/constants";
import { FIRST_END_DAYS, MAX_REPEAT_INTERVAL } from "./constants";
import { DateField } from "./DateField";
import { FormRow } from "./FormRow";
import { Stepper } from "./Stepper";
import { dayAfter } from "./when";

type CustomRepeatProps = {
  value: RecurringConfig;
  // The day it starts on, "YYYY-MM-DD"
  day: string;
  onChange: (value: RecurringConfig) => void;
};

const DAYS = MONDAY_FIRST.map((day) => ({ value: day, label: WEEKDAY_NAMES[day] ?? "" }));
const MONTH_DAYS = [
  { value: false, label: "same day" },
  { value: true, label: "last day" },
];

export function CustomRepeat({ value, day, onChange }: CustomRepeatProps) {
  const lastDay = value.anchorDay === LAST_DAY_OF_MONTH;
  const units = RECURRING_FREQUENCIES.map(({ value: frequency, label }) => ({
    value: frequency,
    label: value.interval === 1 ? label : `${label}s`,
  }));

  return (
    <View style={styles.custom}>
      <FormRow label="every">
        <Stepper
          label="how many"
          value={value.interval}
          max={MAX_REPEAT_INTERVAL}
          onChange={(interval) => onChange({ ...value, interval })}
        />
        <Segments
          label="every"
          options={units}
          isSelected={(frequency) => frequency === value.frequency}
          onPress={(frequency) => {
            if (frequency === value.frequency) return;
            onChange({ ...value, frequency, weekdays: undefined, anchorDay: undefined });
          }}
        />
      </FormRow>
      {value.frequency === "weekly" && (
        <FormRow label="on" hint={value.weekdays ? undefined : "the due date's day"}>
          <Segments
            label="on"
            many
            options={DAYS}
            isSelected={(day) => value.weekdays?.includes(day) ?? false}
            onPress={(day) => onChange(toggleRepeatDay(value, day))}
          />
        </FormRow>
      )}
      {value.frequency === "monthly" && (
        <FormRow label="on">
          <Segments
            label="on"
            options={MONTH_DAYS}
            isSelected={(last) => last === lastDay}
            onPress={(last) => {
              if (last === lastDay) return;
              onChange({ ...value, anchorDay: last ? LAST_DAY_OF_MONTH : undefined });
            }}
          />
        </FormRow>
      )}
      <FormRow label="ends">
        <DateField
          label="ends"
          value={value.endDate ?? ""}
          time="never"
          empty="never"
          firstDay={dayAfter(day, FIRST_END_DAYS)}
          onChange={(end) => onChange({ ...value, endDate: end || null })}
        />
      </FormRow>
    </View>
  );
}

const styles = StyleSheet.create({
  custom: { gap: SPACE.medium, paddingTop: SPACE.small },
});
