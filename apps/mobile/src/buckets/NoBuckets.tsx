import { StyleSheet, View } from "react-native";
import { Capy } from "@/components/Capy";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import { FIRST_SYNC_NOTICES, GETTING_BUCKETS, NO_BUCKETS } from "./constants";

// Either there are none, or they have not reached this phone yet
export function NoBuckets() {
  const { snapshot, status, refresh } = useSync();
  const known = snapshot?.downloaded || status === "ok";
  const problem = status && FIRST_SYNC_NOTICES[status];
  return (
    <View style={styles.screen}>
      <Capy size={96} />
      <Text accessibilityLiveRegion="polite" color="mutedForeground" style={styles.text}>
        {problem ?? (known ? NO_BUCKETS : GETTING_BUCKETS)}
      </Text>
      {(known || problem) && <TextButton label="check again" onPress={() => void refresh()} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: SPACE.medium,
    padding: SPACE.large,
  },
  text: { textAlign: "center" },
});
