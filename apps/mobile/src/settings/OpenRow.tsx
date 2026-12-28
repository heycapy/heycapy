import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { ROW } from "./row";

type OpenRowProps = {
  label: string;
  value?: string;
  mark?: ReactNode;
  danger?: boolean;
  onPress: () => void;
};

// Opens a page of its own
export function OpenRow({ label, value, mark, danger = false, onPress }: OpenRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
    >
      <Text color={danger ? "destructive" : undefined}>{label}</Text>
      <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
        {value}
      </Text>
      {mark && <View style={styles.mark}>{mark}</View>}
      <View style={ROW.arrow}>
        <Icon name="right" color="mutedForeground" size={16} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({ mark: { marginRight: -4 } });
