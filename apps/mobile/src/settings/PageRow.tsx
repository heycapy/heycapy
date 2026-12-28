import { Pressable } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { ROW } from "./row";

type PageRowProps = { label: string; value?: string; onPress: () => void };

export function PageRow({ label, value, onPress }: PageRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
    >
      <Text>{label}</Text>
      <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
        {value}
      </Text>
      <Icon name="right" color="mutedForeground" size={16} />
    </Pressable>
  );
}
