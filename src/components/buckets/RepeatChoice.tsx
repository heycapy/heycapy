import { useState } from "react";
import { OptionButton } from "@/components/ui/OptionButton";
import { CUSTOM_REPEAT } from "@heycapy/core/items/constants";
import { isChoice, repeatChoices } from "@heycapy/core/items/repeat-choices";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { dayNumber } from "@heycapy/core/time/day";
import { EVERY_WEEKEND } from "./constants";
import { RecurringPicker } from "./RecurringPicker";
import { RepeatEnd } from "./RepeatEnd";

type RepeatChoiceProps = {
  recurring: RecurringConfig | null | undefined;
  day: string;
  onChange: (v: RecurringConfig | null) => void;
  onDone: () => void;
};

// The usual repeats in one tap, anything else is the full picker under "custom"
export function RepeatChoice({ recurring, day, onChange, onDone }: RepeatChoiceProps) {
  const value = recurring?.enabled ? recurring : null;
  const usual = repeatChoices(day, value);
  const choices = [...usual.slice(0, 2), EVERY_WEEKEND, ...usual.slice(2)];
  const picked = value && choices.find((c) => isChoice(c, { ...value, endDate: null }, day));
  const [customOpen, setCustomOpen] = useState(!!value && !picked);
  const custom = !!value && (customOpen || !picked);

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="repeat" className="flex flex-wrap gap-1.5">
        {choices.map(({ label, config }) => (
          <OptionButton
            soft
            key={label}
            active={!custom && picked?.label === label}
            onClick={() => {
              setCustomOpen(false);
              onChange({ ...config, endDate: value?.endDate ?? null });
            }}
          >
            {label}
          </OptionButton>
        ))}
        <OptionButton
          soft
          active={custom}
          onClick={() => {
            setCustomOpen(true);
            if (!value) onChange(CUSTOM_REPEAT);
          }}
        >
          custom
        </OptionButton>
        {value && (
          <OptionButton
            soft
            onClick={() => {
              setCustomOpen(false);
              onChange(null);
              onDone();
            }}
          >
            no repeat
          </OptionButton>
        )}
      </div>
      {custom && (
        <RecurringPicker recurring={recurring} deadlineDay={dayNumber(day)} onChange={onChange} />
      )}
      {value && (
        <RepeatEnd
          value={value.endDate}
          day={day}
          onChange={(endDate) => onChange({ ...value, endDate })}
        />
      )}
    </div>
  );
}
