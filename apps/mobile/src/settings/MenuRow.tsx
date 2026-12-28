import { useState } from "react";
import { View } from "react-native";
import { Icon } from "@/components/Icon";
import { Menu, type MenuChoice } from "@/components/Menu";
import { Text } from "@/components/Text";
import { ROW } from "./row";

type MenuRowProps = { label: string; value: string; choices: MenuChoice[] };

export function MenuRow({ label, value, choices }: MenuRowProps) {
  // The phone's menu wraps what is in it, so the row has to be told how wide to be
  const [width, setWidth] = useState<number>();

  return (
    <View onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <Menu choices={choices}>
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
