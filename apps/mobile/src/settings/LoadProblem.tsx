import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { ROW } from "./row";

export function LoadProblem({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <View style={styles.problem}>
      <Text size="small" color="mutedForeground" style={ROW.label}>
        {error}
      </Text>
      <TextButton label="try again" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  problem: { flexDirection: "row", alignItems: "center", gap: 12 },
});
