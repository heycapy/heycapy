import { StyleSheet, View } from "react-native";
import { browserTimezone } from "@heycapy/core/time/editor";
import { Group } from "@/components/Group";
import { Icon } from "@/components/Icon";
import { Menu } from "@/components/Menu";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";
import { FIRST_END_DAYS } from "./constants";
import { endChoices, endText } from "@heycapy/core/items/repeat-choices";
import { dayAfter } from "./when";
import { WhenPanel } from "./WhenPanel";

type RepeatEndProps = {
  value: string | null | undefined;
  // The day the repeat starts on
  day: string;
  calendar: boolean;
  onCalendar: (open: boolean) => void;
  onChange: (end: string | null) => void;
};

export function RepeatEnd({ value, day, calendar, onCalendar, onChange }: RepeatEndProps) {
  const end = value ?? null;
  const choices = endChoices(day).map((choice) => ({
    label: choice.label,
    picked: choice.end === end,
    onPick: () => {
      onCalendar(false);
      onChange(choice.end);
    },
  }));
  const own = {
    label: "pick a day…",
    picked: !choices.some(({ picked }) => picked),
    onPick: () => onCalendar(true),
  };

  return (
    <View style={styles.end}>
      <Group>
        <Menu choices={[...choices, own]}>
          <View
            accessible
            accessibilityRole="button"
            accessibilityLabel={`ends, ${endText(end)}`}
            style={styles.row}
          >
            <Text>ends</Text>
            <Text color="mutedForeground" numberOfLines={1} style={styles.value}>
              {endText(end)}
            </Text>
            <Icon name="choose" color="mutedForeground" size={16} />
          </View>
        </Menu>
      </Group>
      {calendar && (
        <WhenPanel
          mode="date"
          value={end ?? ""}
          zone={browserTimezone()}
          time="never"
          firstDay={dayAfter(day, FIRST_END_DAYS)}
          onChange={onChange}
          onClose={() => onCalendar(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  end: { gap: SPACE.small },
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: SPACE.medium,
  },
  value: { flex: 1, textAlign: "right" },
});
