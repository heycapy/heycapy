import { View } from "react-native";
import { Text } from "@/components/Text";
import { ROW } from "./row";

// A setting that can only be looked at
export function ValueRow({ label, value }: { label: string; value: string | undefined }) {
  return (
    <View accessible style={ROW.row}>
      <Text>{label}</Text>
      <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
        {value}
      </Text>
    </View>
  );
}
