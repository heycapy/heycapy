import { MenuRow } from "./MenuRow";

type ChoiceRowProps<Value> = {
  label: string;
  value: Value;
  options: readonly Value[];
  onPick: (value: Value) => void;
};

export function ChoiceRow<Value extends string>({
  label,
  value,
  options,
  onPick,
}: ChoiceRowProps<Value>) {
  return (
    <MenuRow
      label={label}
      value={value}
      choices={options.map((option) => ({
        label: option,
        picked: option === value,
        onPick: () => onPick(option),
      }))}
    />
  );
}
