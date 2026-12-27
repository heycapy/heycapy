import { useState } from "react";
import { View } from "react-native";
import { CUSTOM_REPEAT } from "@heycapy/core/items/constants";
import { describeRepeat } from "@heycapy/core/items/repeat-label";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { ChoiceList } from "@/components/ChoiceList";
import { ChoiceRow } from "@/components/ChoiceRow";
import { CustomRepeat } from "./CustomRepeat";
import { isChoice, repeatChoices } from "./repeat-choices";

type RepeatInputProps = {
  value: RecurringConfig | null;
  // The due date's day, "YYYY-MM-DD"
  day: string;
  onChange: (value: RecurringConfig | null) => void;
  onDone: () => void;
};

export function RepeatInput({ value, day, onChange, onDone }: RepeatInputProps) {
  const choices = repeatChoices(day, value);
  const chosen = value ? choices.find((choice) => isChoice(choice, value, day)) : undefined;
  const [customOpen, setCustomOpen] = useState(false);
  const custom = value !== null && (customOpen || !chosen);

  function choose(next: RecurringConfig | null) {
    onChange(next);
    onDone();
  }

  return (
    <View>
      <ChoiceList label="repeat">
        <ChoiceRow
          role="radio"
          label="never"
          selected={value === null}
          onPress={() => choose(null)}
        />
        {choices.map((choice) => (
          <ChoiceRow
            key={`${choice.label} ${choice.hint}`}
            role="radio"
            label={choice.label}
            hint={choice.hint}
            selected={!custom && choice === chosen}
            onPress={() => (choice === chosen ? onDone() : choose(choice.config))}
          />
        ))}
        <ChoiceRow
          role="radio"
          label="custom"
          hint={custom ? describeRepeat(value) : undefined}
          selected={custom}
          onPress={() => {
            setCustomOpen(true);
            if (!value) onChange(CUSTOM_REPEAT);
          }}
        />
      </ChoiceList>
      {custom && <CustomRepeat value={value} onChange={onChange} />}
    </View>
  );
}
