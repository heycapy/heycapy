import { StyleSheet } from "react-native";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";
import { SYNC_NOTICES, waitingNotice } from "./constants";
import { useSync } from "./SyncProvider";

export function SyncNotice() {
  const { snapshot, status } = useSync();
  const waiting = snapshot?.queue.length ?? 0;
  const notice =
    status === "retry" && waiting > 0 ? waitingNotice(waiting) : status && SYNC_NOTICES[status];
  if (!notice) return null;
  return (
    <Text
      accessibilityLiveRegion="polite"
      size="small"
      color="mutedForeground"
      style={styles.notice}
    >
      {notice}
    </Text>
  );
}

const styles = StyleSheet.create({
  notice: { paddingHorizontal: SPACE.medium, paddingTop: SPACE.small },
});
