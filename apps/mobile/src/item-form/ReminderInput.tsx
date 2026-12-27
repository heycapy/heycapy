import { useState } from "react";
import { View } from "react-native";
import { MAX_REMINDERS_PER_ITEM, REMINDER_PRESETS } from "@heycapy/core/reminders/constants";
import { describeReminder, withReminder } from "@heycapy/core/reminders/custom";
import { ChoiceList } from "@/components/ChoiceList";
import { ChoiceRow } from "@/components/ChoiceRow";
import { Text } from "@/components/Text";
import { CustomReminder } from "./CustomReminder";

type ReminderInputProps = {
  value: number[];
  allDay: boolean;
  onChange: (value: number[]) => void;
};

export function ReminderInput({ value, allDay, onChange }: ReminderInputProps) {
  // Its own times stay in the list when unticked, until it is closed
  const [offered, setOffered] = useState(() => [...new Set([...REMINDER_PRESETS, ...value])]);
  const [adding, setAdding] = useState(false);
  const full = value.length >= MAX_REMINDERS_PER_ITEM;

  function add(mins: number) {
    setOffered([...new Set([...offered, mins])]);
    onChange(withReminder(value, mins));
    setAdding(false);
  }

  return (
    <View>
      {full && (
        <Text size="small" color="mutedForeground">
          that&apos;s the most · untick one to pick another
        </Text>
      )}
      <ChoiceList label="reminders">
        {[...offered]
          .sort((a, b) => a - b)
          .map((mins) => {
            const picked = value.includes(mins);
            return (
              <ChoiceRow
                key={mins}
                role="checkbox"
                label={describeReminder(mins, allDay)}
                selected={picked}
                disabled={full && !picked}
                onPress={() =>
                  onChange(picked ? value.filter((m) => m !== mins) : withReminder(value, mins))
                }
              />
            );
          })}
        <ChoiceRow
          role="button"
          label="another time"
          disabled={full}
          onPress={() => setAdding(!adding)}
        />
      </ChoiceList>
      {adding && !full && <CustomReminder onAdd={add} />}
    </View>
  );
}
