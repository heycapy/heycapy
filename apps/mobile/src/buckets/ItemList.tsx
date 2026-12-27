import { useState } from "react";
import { useRouter } from "expo-router";
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import type { SyncedItem } from "@heycapy/core/items/list";
import { Text } from "@/components/Text";
import { useSync } from "@/sync/SyncProvider";
import { COLORS, SPACE } from "@/theme/constants";
import { bucketColor } from "./color";
import { useItemActions } from "./ItemActionsProvider";
import { ItemRow } from "./ItemRow";
import { canChange, type ListedItem } from "./items";
import { UndoBar } from "./UndoBar";

type ItemListProps = {
  items: ListedItem[];
  now: Date;
  emptyText: string;
  // For a list of more than one bucket
  showBucket?: boolean;
  // Tapping the empty space does it too. Left out where nothing can be added
  onAdd?: () => void;
};

export function ItemList({ items, now, emptyText, showBucket = false, onAdd }: ItemListProps) {
  const { refresh } = useSync();
  const { toggle } = useItemActions();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const edit = (item: SyncedItem) =>
    router.push({ pathname: "/edit", params: { bucket: item.bucketId, item: item.id } });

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
        ListFooterComponent={
          // The plus says the same to a screen reader
          <Pressable accessible={false} disabled={!onAdd} onPress={onAdd} style={styles.space}>
            {items.length === 0 && (
              <Text color="mutedForeground" style={styles.empty}>
                {emptyText}
              </Text>
            )}
          </Pressable>
        }
        ListFooterComponentStyle={styles.space}
        contentContainerStyle={styles.content}
      />
      <UndoBar />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1 },
  space: { flexGrow: 1, minHeight: 96 },
  empty: { textAlign: "center", padding: SPACE.large },
});
