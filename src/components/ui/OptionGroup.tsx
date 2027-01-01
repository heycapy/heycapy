"use client";

import { OptionButton } from "./OptionButton";

type OptionGroupProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T | T[];
  onChange: (v: T) => void;
  multi?: boolean;
  disabled?: boolean;
  // For two or three short choices: one bar with equal parts
  segmented?: boolean;
};

export function OptionGroup<T extends string>({
  options,
  value,
  onChange,
  multi,
  disabled,
  segmented,
}: OptionGroupProps<T>) {
  return (
    <div
      className={
        segmented ? "bg-foreground/6 rounded-panel flex gap-1 p-1" : "flex flex-wrap gap-1.5"
      }
    >
      {options.map((opt) => {
        const active = multi ? (value as T[]).includes(opt.value) : (value as T) === opt.value;
        return (
          <OptionButton
            key={opt.value}
            active={active}
            onClick={() => onChange(opt.value)}
            disabled={disabled}
            segment={segmented}
          >
            {opt.label}
          </OptionButton>
        );
      })}
    </div>
  );
}
