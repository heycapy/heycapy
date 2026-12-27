import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { ChoiceGrid } from "@/components/ChoiceGrid";
import { isChoice, isCustom, repeatChoices } from "./repeat-choices";

type RepeatInputProps = {
  value: RecurringConfig | null;
  // The day it starts on, "YYYY-MM-DD"
  day: string;
  onPick: (value: RecurringConfig | null) => void;
  onCustom: () => void;
};

export function RepeatInput({ value, day, onPick, onCustom }: RepeatInputProps) {
  return (
    <ChoiceGrid
      label="repeat"
      choices={[
        ...repeatChoices(day, value).map(({ label, config }) => {
          const selected = value !== null && isChoice({ label, config }, value, day);
          return { key: label, label, selected, onPress: () => onPick(selected ? null : config) };
        }),
        {
          key: "custom",
          label: "custom",
          selected: value !== null && isCustom(value, day),
          onPress: onCustom,
        },
      ]}
    />
  );
}
