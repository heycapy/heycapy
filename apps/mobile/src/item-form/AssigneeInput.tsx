import { ChoiceGrid } from "@/components/ChoiceGrid";
import { assignedIds, toggled, type Assigned, type Person } from "./people";

type AssigneeInputProps = {
  people: Person[];
  value: Assigned;
  onChange: (value: Assigned) => void;
};

export function AssigneeInput({ people, value, onChange }: AssigneeInputProps) {
  const ids = assignedIds(people, value);
  return (
    <ChoiceGrid
      label="for"
      many
      choices={people.map(({ userId, name }) => ({
        key: String(userId),
        label: name,
        selected: ids.includes(userId),
        onPress: () => onChange(toggled(people, value, userId)),
      }))}
    />
  );
}
