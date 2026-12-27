import { ChoiceList } from "@/components/ChoiceList";
import { ChoiceRow } from "@/components/ChoiceRow";
import { assignedIds, toggled, type Assigned, type Person } from "./people";

type AssigneeInputProps = {
  people: Person[];
  value: Assigned;
  onChange: (value: Assigned) => void;
};

export function AssigneeInput({ people, value, onChange }: AssigneeInputProps) {
  const ids = assignedIds(people, value);
  return (
    <ChoiceList label="for">
      {people.map(({ userId, name }) => (
        <ChoiceRow
          key={userId}
          role="checkbox"
          label={name}
          selected={ids.includes(userId)}
          onPress={() => onChange(toggled(people, value, userId))}
        />
      ))}
    </ChoiceList>
  );
}
