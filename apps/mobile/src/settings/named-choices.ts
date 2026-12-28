import type { MenuChoice } from "@/components/Menu";

export function namedChoices<Value extends string>(
  names: Record<Value, string>,
  picked: string,
  onPick: (value: Value) => void
): MenuChoice[] {
  return (Object.keys(names) as Value[]).map((value) => ({
    label: names[value],
    picked: value === picked,
    onPick: () => onPick(value),
  }));
}
