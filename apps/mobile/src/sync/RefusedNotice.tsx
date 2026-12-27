import { StyleSheet, View } from "react-native";
import { rejectionMessage } from "@heycapy/core/sync/rejections";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { SPACE } from "@/theme/constants";
import { useSync } from "./SyncProvider";

// Changes the server refused: they stop showing in the lists, so this says why
export function RefusedNotice() {
  const { snapshot, dismissRefusals } = useSync();
  if (!snapshot || snapshot.refusals.length === 0) return null;
  return (
    <View accessibilityRole="alert" style={styles.notice}>
      <View style={styles.messages}>
        {snapshot.refusals.map((refusal) => (
          <Text key={refusal.id} size="small" color="destructive">
            {rejectionMessage(refusal)}
          </Text>
        ))}
      </View>
      <TextButton label="ok" onPress={() => void dismissRefusals()} />
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.medium,
    paddingHorizontal: SPACE.medium,
    paddingTop: SPACE.small,
  },
  messages: { flex: 1, gap: 4 },
});
