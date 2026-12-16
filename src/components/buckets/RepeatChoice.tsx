import { useState } from "react";
import { OptionButton } from "@/components/ui/OptionButton";
import { REPEAT_PRESETS } from "@/lib/items/constants";
import { repeatPreset } from "@/lib/items/repeat-presets";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { RecurringPicker, type RecurringPickerProps } from "./RecurringPicker";

const CUSTOM_START: RecurringConfig = {
  enabled: true,
  frequency: "monthly",
  interval: 1,
  endDate: null,
};

type RepeatChoiceProps = RecurringPickerProps & { onDone: () => void };

// The usual repeats in one tap, anything else is the full picker under "custom"
export function RepeatChoice({ onDone, ...picker }: RepeatChoiceProps) {
  const { recurring, onChange } = picker;
  const [customOpen, setCustomOpen] = useState(false);
  const preset = repeatPreset(recurring);
  const on = !!recurring?.enabled;
  const custom = on && (customOpen || preset === null);

  function choose(config: RecurringConfig) {
    setCustomOpen(false);
    onChange(config);
    onDone();
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="repeat" className="flex flex-wrap gap-1.5">
        {REPEAT_PRESETS.map(({ id, label, config }) => (
          <OptionButton
            soft
            key={id}
            active={!custom && preset === id}
            onClick={() =>
              choose({
                ...config,
                weekdays: "weekdays" in config ? [...config.weekdays] : undefined,
              })
            }
          >
            {label}
          </OptionButton>
        ))}
        <OptionButton
          soft
          active={custom}
          onClick={() => {
            setCustomOpen(true);
            if (!on) onChange(CUSTOM_START);
          }}
        >
          custom
        </OptionButton>
        {on && (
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
      {custom && <RecurringPicker {...picker} />}
    </div>
  );
}
