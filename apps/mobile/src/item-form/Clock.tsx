import { StyleSheet, View } from "react-native";
import { IconButton } from "@/components/IconButton";
import { Segments } from "@/components/Segments";
import { SPACE } from "@/theme/constants";
import {
  HOURS,
  QUARTERS,
  hourOf,
  isPm,
  moved,
  withHour,
  withMinute,
  withPm,
  type Minutes,
} from "./clock-time";
import { FIRST_CLOCK_TIME } from "./constants";

type ClockProps = { value: Minutes | null; onPick: (time: Minutes) => void };

const HALVES = [HOURS.slice(0, 6), HOURS.slice(6)].map((hours) =>
  hours.map((hour) => ({ value: hour, label: String(hour) }))
);
const MINUTES = QUARTERS.map((minute) => ({
  value: minute,
  label: `:${String(minute).padStart(2, "0")}`,
}));
const PARTS = [
  { value: false, label: "am" },
  { value: true, label: "pm" },
];

export function Clock({ value, onPick }: ClockProps) {
  const time = value ?? FIRST_CLOCK_TIME;
  const set = value !== null;
  return (
    <View style={styles.clock}>
      {HALVES.map((hours) => (
        <Segments
          key={hours[0]?.value}
          label="hour"
          options={hours}
          isSelected={(hour) => set && hour === hourOf(time)}
          onPress={(hour) => onPick(withHour(time, hour))}
        />
      ))}
      <Segments
        label="minutes"
        options={MINUTES}
        isSelected={(minute) => set && minute === time % 60}
        onPress={(minute) => onPick(withMinute(time, minute))}
      />
      <View style={styles.last}>
        <IconButton
          icon="minus"
          label="one minute earlier"
          onPress={() => onPick(moved(time, -1))}
        />
        <View style={styles.parts}>
          <Segments
            label="am or pm"
            options={PARTS}
            isSelected={(pm) => set && pm === isPm(time)}
            onPress={(pm) => onPick(withPm(time, pm))}
          />
        </View>
        <IconButton icon="plus" label="one minute later" onPress={() => onPick(moved(time, 1))} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clock: { gap: SPACE.small },
  last: { flexDirection: "row", gap: SPACE.small },
  parts: { flex: 1 },
});
