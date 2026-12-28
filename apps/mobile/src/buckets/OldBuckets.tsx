import { View } from "react-native";
import type { OldBucket } from "@heycapy/core/buckets/old";
import { Text } from "@/components/Text";
import { Rows } from "@/settings/Rows";
import { NO_OLD_BUCKETS, OLD_BUCKETS } from "./constants";
import { ListsPage, type ListsPageProps } from "./ListsPage";
import { OldBucketRow } from "./OldBucketRow";

const KINDS = ["archived", "deleted"] as const;

export function OldBuckets({ buckets, ...page }: ListsPageProps & { buckets: OldBucket[] }) {
  return (
    <ListsPage title={OLD_BUCKETS} {...page}>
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
    </ListsPage>
  );
}
