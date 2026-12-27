import { StyleSheet } from "react-native";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";
import { SYNC_NOTICES } from "./constants";
import { useSync } from "./SyncProvider";

export function SyncNotice() {
  const { status } = useSync();
  const notice = status && SYNC_NOTICES[status];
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
