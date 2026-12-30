import { DatePicker } from "@/components/ui/DatePicker";
import { OptionButton } from "@/components/ui/OptionButton";
import { endChoices, endName } from "@heycapy/core/items/repeat-choices";
import { LABEL } from "@/components/layout/settings-constants";

type RepeatEndProps = {
  value: string | null;
  day: string;
  onChange: (end: string | null) => void;
};

export function RepeatEnd({ value, day, onChange }: RepeatEndProps) {
  const choices = endChoices(day);
  const ownDay = choices.every(({ end }) => end !== value) ? value : null;

  return (
    <div className="border-border flex flex-col gap-2 border-t pt-3">
      <span className={LABEL}>ends</span>
      <div role="group" aria-label="ends" className="flex flex-wrap gap-1.5">
        {choices.map(({ label, end }) => (
          <OptionButton soft key={label} active={value === end} onClick={() => onChange(end)}>
            {label}
          </OptionButton>
        ))}
        <DatePicker
          value={value ?? ""}
          first={day}
          trigger={{ label: ownDay ? `on ${endName(ownDay)}` : "on a day…", active: !!ownDay }}
          onChange={(end) => onChange(end || null)}
        />
      </div>
    </div>
  );
}
