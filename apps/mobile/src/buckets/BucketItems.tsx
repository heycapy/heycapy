import { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { listBucketItems } from "@heycapy/core/items/list";
import { isClosedStatus } from "@heycapy/core/items/status";
import { parseItemsRules } from "@heycapy/core/rules/parse";
import { browserTimezone } from "@heycapy/core/time/editor";
import { Text } from "@/components/Text";
import type { Snapshot } from "@/sync/snapshot";
import { useSync } from "@/sync/SyncProvider";
import { COLORS, SPACE } from "@/theme/constants";
import { bucketColor } from "./color";
import { ALL_DONE, NO_ITEMS } from "./constants";
import { ItemRow } from "./ItemRow";

type BucketItemsProps = { bucket: SyncedBucket; snapshot: Snapshot };

export function BucketItems({ bucket, snapshot }: BucketItemsProps) {
  const { userId, refresh } = useSync();
  const { bottom } = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const { sortBy = "manual", showCompleted = true } = parseItemsRules(bucket.itemsRules);

  const items = useMemo(
    () =>
      listBucketItems(snapshot.records, bucket.id, sortBy, {
        queue: snapshot.queue,
        userId,
        zone: browserTimezone(),
        now: snapshot.readAt,
      }),
    [snapshot, bucket.id, sortBy, userId]
  );
  const shown = showCompleted ? items : items.filter((i) => !isClosedStatus(i.status));

  function pull() {
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  }

  return (
    <FlatList
      data={shown}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <ItemRow item={item} color={bucketColor(bucket.colorIndex)} now={snapshot.readAt} />
      )}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={pull}
          tintColor={COLORS.mutedForeground}
        />
      }
      ListEmptyComponent={
        <Text color="mutedForeground" style={styles.empty}>
          {items.length > 0 ? ALL_DONE : NO_ITEMS}
        </Text>
      }
      contentContainerStyle={{ paddingTop: SPACE.small, paddingBottom: bottom + SPACE.large }}
    />
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: "center", padding: SPACE.large },
});
