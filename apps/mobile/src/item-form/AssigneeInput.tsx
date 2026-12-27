import { StyleSheet, View } from "react-native";
import { Chip } from "@/components/Chip";
import { SPACE } from "@/theme/constants";
import { assignedIds, toggled, type Assigned, type Person } from "./people";

type AssigneeInputProps = {
  people: Person[];
  value: Assigned;
  onChange: (value: Assigned) => void;
};

export function AssigneeInput({ people, value, onChange }: AssigneeInputProps) {
  const ids = assignedIds(people, value);
  return (
    <View style={styles.chips}>
      {people.map(({ userId, name }) => (
        <Chip
          key={userId}
          role="checkbox"
          label={name}
          selected={ids.includes(userId)}
          onPress={() => onChange(toggled(people, value, userId))}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.small },
});
