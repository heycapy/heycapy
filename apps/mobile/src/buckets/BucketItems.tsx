import { useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_STATUS } from "@heycapy/core/items/constants";
import { listBucketItems, type SyncedItem } from "@heycapy/core/items/list";
import { isClosedStatus } from "@heycapy/core/items/status";
import { parseItemsRules } from "@heycapy/core/rules/parse";
import { browserTimezone } from "@heycapy/core/time/editor";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import type { Snapshot } from "@/sync/snapshot";
import { useSync } from "@/sync/SyncProvider";
import { COLORS, SPACE } from "@/theme/constants";
import { bucketColor } from "./color";
import { ALL_DONE, NO_ITEMS } from "./constants";
import { ItemRow } from "./ItemRow";
import { TickedBar } from "./TickedBar";

type BucketItemsProps = { bucket: SyncedBucket; snapshot: Snapshot };

export function BucketItems({ bucket, snapshot }: BucketItemsProps) {
  const { userId, refresh, change } = useSync();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [ticked, setTicked] = useState<SyncedItem | null>(null);
  const {
    sortBy = "manual",
    showCompleted = true,
    readonly = false,
  } = parseItemsRules(bucket.itemsRules);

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

  function setStatus(item: SyncedItem, status: string) {
    return change({ type: "item.patch", id: item.id, patch: { status } });
  }

  async function toggle(item: SyncedItem) {
    const done = item.status === ITEM_STATUS.completed;
    const saved = await setStatus(item, done ? ITEM_STATUS.active : ITEM_STATUS.completed);
    setTicked(saved && !done ? item : null);
  }

  function pull() {
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  }

  return (
    <View style={styles.screen}>
      <View style={styles.screen}>
        <FlatList
          data={shown}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ItemRow
              item={item}
              color={bucketColor(bucket.colorIndex)}
              now={snapshot.readAt}
              onTick={readonly ? undefined : () => void toggle(item)}
            />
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
          contentContainerStyle={{
            paddingTop: SPACE.small,
            paddingBottom: (readonly ? bottom : 0) + SPACE.large,
          }}
        />
        {ticked && (
          <TickedBar
            key={ticked.id}
            item={ticked}
            onUndo={() => {
              setTicked(null);
              void setStatus(ticked, ticked.status);
            }}
            onGone={() => setTicked(null)}
          />
        )}
      </View>
      {!readonly && (
        <View style={[styles.footer, { paddingBottom: Math.max(bottom, SPACE.medium) }]}>
          <Button
            label="add item"
            onPress={() => router.push({ pathname: "/add", params: { bucket: bucket.id } })}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  footer: { paddingHorizontal: SPACE.medium, paddingTop: SPACE.small },
  empty: { textAlign: "center", padding: SPACE.large },
});
