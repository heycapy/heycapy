import { Pressable, View } from "react-native";
import { ListDot } from "@/buckets/ListDot";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import type { IconName } from "@/components/icons";
import { useColors } from "@/theme/ThemeProvider";
import { ROW } from "./row";

type PageRowProps = {
  icon: IconName;
  label: string;
  value?: string;
  // Has something not seen yet
  marked?: boolean;
  onPress: () => void;
};

export function PageRow({ icon, label, value, marked = false, onPress }: PageRowProps) {
  const colors = useColors();
  const spoken = marked ? "not read yet" : value;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ? `${label}, ${spoken}` : label}
      onPress={onPress}
      style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
    >
      <Icon name={icon} color="mutedForeground" />
      <Text>{label}</Text>
      <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
        {value}
      </Text>
      {marked && <ListDot color={colors.primary} />}
      <View style={ROW.arrow}>
        <Icon name="right" color="mutedForeground" size={16} />
      </View>
    </Pressable>
  );
}
