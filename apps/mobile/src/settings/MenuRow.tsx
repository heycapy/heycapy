import { View } from "react-native";
import { Icon } from "@/components/Icon";
import type { MenuChoice } from "@/components/Menu";
import { RowMenu } from "@/components/RowMenu";
import { Text } from "@/components/Text";
import { ROW } from "./row";

type MenuRowProps = { label: string; value: string; choices: MenuChoice[] };

export function MenuRow({ label, value, choices }: MenuRowProps) {
  return (
    <RowMenu spoken={`${label}, ${value}`} choices={choices}>
      <View style={ROW.row}>
        <Text>{label}</Text>
        <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
          {value}
        </Text>
        <View style={ROW.arrow}>
          <Icon name="choose" color="mutedForeground" size={16} />
        </View>
      </View>
    </RowMenu>
  );
}
