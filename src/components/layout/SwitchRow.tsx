import { Toggle } from "@/components/ui/Toggle";
import { LABEL } from "./settings-constants";

type SwitchRowProps = {
  label: string;
  // What a screen reader says, where the row's own words aren't enough
  name?: string;
  on: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
};

export function SwitchRow({ label, name = label, on, onChange, disabled }: SwitchRowProps) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <label className={LABEL}>{label}</label>
      <div className="flex shrink-0">
        <Toggle label={name} value={on} onChange={onChange} disabled={disabled} />
      </div>
    </div>
  );
}
