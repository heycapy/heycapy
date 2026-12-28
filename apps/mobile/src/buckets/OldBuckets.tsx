import { useEffect } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import type { OldBucket } from "@heycapy/core/buckets/old";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { PageBar } from "@/settings/PageBar";
import { Rows } from "@/settings/Rows";
import { SPACE } from "@/theme/constants";
import { NO_OLD_BUCKETS, OLD_BUCKETS } from "./constants";
import { OldBucketRow } from "./OldBucketRow";

const KINDS = ["archived", "deleted"] as const;

type OldBucketsProps = { buckets: OldBucket[]; onBack: () => void; onClose: () => void };

export function OldBuckets({ buckets, onBack, onClose }: OldBucketsProps) {
  const { heading } = useLookParts();

  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack();
      return true;
    });
    return () => listener.remove();
  }, [onBack]);

  return (
    <View>
      <PageBar from="lists" onBack={onBack} onClose={onClose} />
      <View style={styles.content}>
        <Text accessibilityRole="header" style={heading}>
          {OLD_BUCKETS}
        </Text>
        {buckets.length === 0 && <Text color="mutedForeground">{NO_OLD_BUCKETS}</Text>}
        {KINDS.map((kind) => {
          const shown = buckets.filter((bucket) => bucket.kind === kind);
          return (
            shown.length > 0 && (
              <View key={kind}>
                <Text accessibilityRole="header" size="small" color="mutedForeground">
                  {kind}
                </Text>
                <Rows>
                  {shown.map((bucket) => (
                    <OldBucketRow key={bucket.id} bucket={bucket} />
                  ))}
                </Rows>
              </View>
            )
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: SPACE.medium, paddingHorizontal: SPACE.medium, paddingTop: SPACE.small },
});
