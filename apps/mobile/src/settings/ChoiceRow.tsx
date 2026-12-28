import { useState } from "react";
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
  // The phone's menu wraps what is in it, so the row has to be told how wide to be
  const [width, setWidth] = useState<number>();

  return (
    <View onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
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
          style={[ROW.row, { width }]}
        >
          <Text>{label}</Text>
          <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
            {value}
          </Text>
          <View style={ROW.arrow}>
            <Icon name="choose" color="mutedForeground" size={16} />
          </View>
        </View>
      </Menu>
    </View>
  );
}
