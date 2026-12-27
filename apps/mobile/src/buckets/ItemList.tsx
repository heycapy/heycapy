import { useState } from "react";
import { useRouter } from "expo-router";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { ITEM_STATUS } from "@heycapy/core/items/constants";
import type { SyncedItem } from "@heycapy/core/items/list";
import { Text } from "@/components/Text";
import { useSync } from "@/sync/SyncProvider";
import { COLORS, SPACE } from "@/theme/constants";
import { bucketColor } from "./color";
import { ItemRow } from "./ItemRow";
import { canChange, type ListedItem } from "./items";
import { TickedBar } from "./TickedBar";

type ItemListProps = {
  items: ListedItem[];
  now: Date;
  emptyText: string;
  // For a list of more than one bucket
  showBucket?: boolean;
};

export function ItemList({ items, now, emptyText, showBucket = false }: ItemListProps) {
  const { refresh, change } = useSync();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [ticked, setTicked] = useState<SyncedItem | null>(null);

  function setStatus(item: SyncedItem, status: string) {
    return change({ type: "item.patch", id: item.id, patch: { status } });
  }

  async function toggle(item: SyncedItem) {
    const done = item.status === ITEM_STATUS.completed;
    const saved = await setStatus(item, done ? ITEM_STATUS.active : ITEM_STATUS.completed);
    setTicked(saved && !done ? item : null);
  }

  function edit(item: SyncedItem) {
    setTicked(null);
    router.push({ pathname: "/edit", params: { bucket: item.bucketId, item: item.id } });
  }

  function pull() {
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={({ item }) => item.id}
        renderItem={({ item: { item, bucket } }) => (
          <ItemRow
            item={item}
            color={bucketColor(bucket.colorIndex)}
            now={now}
            bucketName={showBucket ? bucket.name : undefined}
            onTick={canChange(bucket) ? () => void toggle(item) : undefined}
            onEdit={canChange(bucket) ? () => edit(item) : undefined}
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
            {emptyText}
          </Text>
        }
        contentContainerStyle={styles.content}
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
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: SPACE.large },
  empty: { textAlign: "center", padding: SPACE.large },
});
