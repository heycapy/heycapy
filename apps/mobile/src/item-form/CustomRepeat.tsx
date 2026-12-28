import { StyleSheet, View } from "react-native";
import { LAST_DAY_OF_MONTH, RECURRING_FREQUENCIES } from "@heycapy/core/items/constants";
import { toggleRepeatDay } from "@heycapy/core/items/repeat";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { MONDAY_FIRST, WEEKDAY_NAMES } from "@heycapy/core/time/constants";
import { Segments } from "@/components/Segments";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { Toggles } from "@/components/Toggles";
import { SPACE } from "@/theme/constants";
import { AmountWheels } from "./AmountWheels";
import { FIRST_END_DAYS, REPEAT_WHEEL_MAX } from "./constants";
import { DateField } from "./DateField";
import { FormRow } from "./FormRow";
import { repeatName } from "./repeat-choices";
import { dayAfter } from "./when";

type CustomRepeatProps = {
  value: RecurringConfig;
  // The day it starts on, "YYYY-MM-DD"
  day: string;
  onChange: (value: RecurringConfig) => void;
  onClose: () => void;
};

const DAYS = MONDAY_FIRST.map((day) => ({ value: day, label: WEEKDAY_NAMES[day] ?? "" }));
const MONTH_DAYS = [
  { value: false, label: "same day" },
  { value: true, label: "last day" },
];

export function CustomRepeat({ value, day, onChange, onClose }: CustomRepeatProps) {
  const lastDay = value.anchorDay === LAST_DAY_OF_MONTH;

  return (
    <View style={styles.custom}>
      <AmountWheels
        label="how many"
        before="every"
        amount={value.interval}
        max={Math.max(REPEAT_WHEEL_MAX, value.interval)}
        unit={value.frequency}
        units={RECURRING_FREQUENCIES}
        onAmount={(interval) => onChange({ ...value, interval })}
        onUnit={(frequency) => {
          if (frequency === value.frequency) return;
          onChange({ ...value, frequency, weekdays: undefined, anchorDay: undefined });
        }}
      />
      {value.frequency === "weekly" && (
        <FormRow label="on" hint={value.weekdays ? undefined : "the due date's day"}>
          <Toggles
            options={DAYS}
            isOn={(day) => value.weekdays?.includes(day) ?? false}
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
      <View style={styles.end}>
        <Text accessibilityLiveRegion="polite" style={styles.says}>
          repeats {repeatName(value)}
        </Text>
        <TextButton label="done" onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  custom: { gap: SPACE.medium, paddingVertical: SPACE.small },
  end: { flexDirection: "row", alignItems: "center", gap: SPACE.medium },
  says: { flex: 1 },
});
