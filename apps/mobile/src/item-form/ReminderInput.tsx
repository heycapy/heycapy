import { MAX_REMINDERS_PER_ITEM } from "@heycapy/core/reminders/constants";
import { describeReminder, withReminder } from "@heycapy/core/reminders/custom";
import { ChoiceGrid } from "@/components/ChoiceGrid";
import { Text } from "@/components/Text";
import { REMINDER_CHOICES } from "./constants";

type ReminderInputProps = {
  value: number[];
  allDay: boolean;
  onChange: (value: number[]) => void;
  onCustom: () => void;
};

export function ReminderInput({ value, allDay, onChange, onCustom }: ReminderInputProps) {
  const full = value.length >= MAX_REMINDERS_PER_ITEM;
  const offered = [...new Set([...REMINDER_CHOICES, ...value])].sort((a, b) => a - b);
  return (
    <>
      {full && (
        <Text size="small" color="mutedForeground">
          that&apos;s the most · take one off to pick another
        </Text>
      )}
      <ChoiceGrid
        label="reminders"
        many
        choices={[
          ...offered.map((mins) => {
            const selected = value.includes(mins);
            return {
              key: String(mins),
              label: describeReminder(mins, allDay),
              selected,
              disabled: full && !selected,
              onPress: () =>
                onChange(selected ? value.filter((m) => m !== mins) : withReminder(value, mins)),
            };
          }),
          { key: "custom", label: "custom", selected: false, disabled: full, onPress: onCustom },
        ]}
      />
    </>
  );
}
