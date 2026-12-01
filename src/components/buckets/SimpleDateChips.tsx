"use client";

import { ItemDateChip } from "./ItemDateChip";
import { TimeField, type TimeValue } from "@/components/ui/TimeField";
import { ADD_DATE_CUSTOM } from "@/constants";
import { browserTimezone } from "@/lib/time";
import type { AddDateChip } from "@/lib/items/add-dates";
import { cn } from "@/lib/utils";

export type CustomDate = { date: string; time: TimeValue };

type SimpleDateChipsProps = {
  chips: AddDateChip[];
  choice: string | null;
  onChoice: (choice: string | null) => void;
  custom: CustomDate;
  onCustom: (custom: CustomDate) => void;
};

function Chip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "font-ui min-h-14 rounded-full border-2 px-5 text-lg font-semibold transition-colors",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border text-foreground hover:bg-muted"
      )}
    >
      {selected && <span aria-hidden>✓ </span>}
      {label}
    </button>
  );
}

export function SimpleDateChips({
  chips,
  choice,
  onChoice,
  custom,
  onCustom,
}: SimpleDateChipsProps) {
  const toggle = (id: string) => onChoice(choice === id ? null : id);
  return (
    <div role="group" aria-label="when" className="flex flex-col gap-3">
      <span className="font-ui text-xl font-bold">when?</span>
      <div className="flex flex-wrap gap-2.5">
        {chips.map((chip) => (
          <Chip
            key={chip.id}
            label={chip.label}
            selected={choice === chip.id}
            onClick={() => toggle(chip.id)}
          />
        ))}
        <Chip
          label="pick a day"
          selected={choice === ADD_DATE_CUSTOM}
          onClick={() => toggle(ADD_DATE_CUSTOM)}
        />
      </div>
      {choice === ADD_DATE_CUSTOM && (
        <div className="flex flex-wrap items-center gap-2">
          <ItemDateChip
            value={custom.date}
            zone={browserTimezone()}
            onChange={(date) => onCustom({ ...custom, date })}
          />
          {custom.date && (
            <TimeField
              value={custom.time}
              onChange={(time) => onCustom({ ...custom, time })}
              allowAllDay
            />
          )}
        </div>
      )}
    </div>
  );
}
