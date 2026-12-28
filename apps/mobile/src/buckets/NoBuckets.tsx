import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { listOldBuckets } from "@heycapy/core/buckets/old";
import { Capy } from "@/components/Capy";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import {
  FIRST_SYNC_NOTICES,
  GETTING_BUCKETS,
  JOIN_BUCKET,
  NEW_BUCKET,
  NO_BUCKETS,
  OLD_BUCKETS,
  TODAY,
} from "./constants";
import { UndoBar } from "./UndoBar";

// Either there are none, or they have not reached this phone yet
export function NoBuckets() {
  const router = useRouter();
  const { snapshot, status, refresh, userId } = useSync();
  const known = snapshot?.downloaded || status === "ok";
  const problem = status && FIRST_SYNC_NOTICES[status];
  const old = snapshot ? listOldBuckets(snapshot.records, userId) : [];
  const openPage = (page: "new" | "old" | "join") =>
    router.push({ pathname: "/lists", params: { bucket: TODAY, page } });
  return (
    <View style={styles.screen}>
      <Capy size={96} />
      <Text accessibilityLiveRegion="polite" color="mutedForeground" style={styles.text}>
        {problem ?? (known ? NO_BUCKETS : GETTING_BUCKETS)}
      </Text>
      {known && !problem && <TextButton label={NEW_BUCKET} onPress={() => openPage("new")} />}
      {snapshot && <TextButton label={JOIN_BUCKET} tone="quiet" onPress={() => openPage("join")} />}
      {old.length > 0 && (
        <TextButton label={OLD_BUCKETS} tone="quiet" onPress={() => openPage("old")} />
      )}
      {(known || problem) && (
        <TextButton
          label="check again"
          tone={problem ? "main" : "quiet"}
          onPress={() => void refresh()}
        />
      )}
      <UndoBar />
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
