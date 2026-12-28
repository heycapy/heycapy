import { Pressable, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import type { IconName } from "@/components/icons";
import { ROW } from "./row";

type PageRowProps = { icon: IconName; label: string; value?: string; onPress: () => void };

export function PageRow({ icon, label, value, onPress }: PageRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
    >
      <Icon name={icon} color="mutedForeground" />
      <Text>{label}</Text>
      <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
        {value}
      </Text>
      <View style={ROW.arrow}>
        <Icon name="right" color="mutedForeground" size={16} />
      </View>
    </Pressable>
  );
}
