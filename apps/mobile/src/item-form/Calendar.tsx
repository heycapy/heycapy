import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MONDAY_FIRST, WEEKDAY_NAMES } from "@heycapy/core/time/constants";
import { IconButton } from "@/components/IconButton";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { dayNumber, monthName, monthOf, moveMonth, spokenDay, weeksOf } from "./month";

type CalendarProps = {
  // "YYYY-MM-DD", or "" for none
  value: string;
  today: string;
  onPick: (day: string) => void;
};

export function Calendar({ value, today, onPick }: CalendarProps) {
  const { radius } = useLookParts();
  const [month, setMonth] = useState(monthOf(value || today));
  const [followed, setFollowed] = useState(value);
  // A day picked elsewhere brings its month along
  if (value !== followed) {
    setFollowed(value);
    if (value) setMonth(monthOf(value));
  }

  return (
    <View>
      <View style={styles.header}>
        <IconButton
          icon="left"
          label="month before"
          onPress={() => setMonth(moveMonth(month, -1))}
        />
        <Text accessibilityLiveRegion="polite" strong>
          {monthName(month)}
        </Text>
        <IconButton icon="right" label="next month" onPress={() => setMonth(moveMonth(month, 1))} />
      </View>
      <View style={styles.week} importantForAccessibility="no-hide-descendants">
        {MONDAY_FIRST.map((day) => (
          <Text key={day} size="small" color="mutedForeground" style={styles.weekday}>
            {WEEKDAY_NAMES[day]?.slice(0, 2)}
          </Text>
        ))}
      </View>
      {weeksOf(month).map((week, index) => (
        <View key={index} style={styles.week}>
          {week.map((day, column) =>
            day === null ? (
              <View key={column} style={styles.day} />
            ) : (
              <Pressable
                key={column}
                accessibilityRole="button"
                accessibilityLabel={day === today ? `today, ${spokenDay(day)}` : spokenDay(day)}
                accessibilityState={{ selected: day === value }}
                onPress={() => onPick(day)}
                style={({ pressed }) => [
                  styles.day,
                  { borderRadius: radius },
                  day === today && styles.today,
                  day === value && styles.picked,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  strong={day === value}
                  color={
                    day === value ? "primaryForeground" : day === today ? "primary" : "foreground"
                  }
                >
                  {dayNumber(day)}
                </Text>
              </Pressable>
            )
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: SPACE.small,
  },
  week: { flexDirection: "row" },
  weekday: { flex: 1, textAlign: "center", paddingVertical: 4 },
  day: {
    flex: 1,
    minHeight: CONTROL_HEIGHT - 4,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "transparent",
  },
  today: { borderColor: COLORS.primary },
  picked: { backgroundColor: COLORS.primary },
  pressed: { opacity: 0.6 },
});
