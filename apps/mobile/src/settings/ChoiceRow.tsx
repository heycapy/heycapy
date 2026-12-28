import { View } from "react-native";
import { Icon } from "@/components/Icon";
import { Menu } from "@/components/Menu";
import { Text } from "@/components/Text";
import { ROW } from "./row";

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
    <Menu
      choices={options.map((option) => ({
        label: option,
        picked: option === value,
        onPick: () => onPick(option),
      }))}
    >
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value}`}
        style={ROW.row}
      >
        <Text>{label}</Text>
        <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
          {value}
        </Text>
        <Icon name="choose" color="mutedForeground" size={16} />
      </View>
    </Menu>
  );
}
