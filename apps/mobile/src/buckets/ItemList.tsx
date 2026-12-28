import { useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { FlatList, Keyboard, RefreshControl, StyleSheet, View } from "react-native";
import type { SyncedItem } from "@heycapy/core/items/list";
import { movedReminderAt } from "@heycapy/core/reminders/later";
import { browserTimezone } from "@heycapy/core/time/editor";
import { Text } from "@/components/Text";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import { useTheme } from "@/theme/ThemeProvider";
import { bucketColor } from "./color";
import { useItemActions } from "./ItemActionsProvider";
import { ItemRow } from "./ItemRow";
import { canChange, isOpen, type ListedItem } from "./items";
import { membersByBucket, othersFor } from "./others";
import { SwipeToMove } from "./SwipeToMove";
import { UndoBar } from "./UndoBar";

type ItemListProps = {
  items: ListedItem[];
  now: Date;
  emptyText: string;
  // For a list of more than one bucket
  showBucket?: boolean;
  // Pulling down moves the drawer there, so it can't refresh
  inDrawer?: boolean;
};

export function ItemList({
  items,
  now,
  emptyText,
  showBucket = false,
  inDrawer = false,
}: ItemListProps) {
  const { theme } = useTheme();
  const { colors } = theme;
  const { refresh, userId } = useSync();
  const { snapshot, toggle, settleItem } = useItemActions();
  const router = useRouter();
  const members = useMemo(() => membersByBucket(snapshot?.records ?? []), [snapshot?.records]);
  const [refreshing, setRefreshing] = useState(false);

  async function open(pathname: "/edit" | "/move", item: SyncedItem) {
    Keyboard.dismiss();
    // The drawer starts from what is kept on the phone
    await settleItem(item.id);
    router.push({ pathname, params: { bucket: item.bucketId, item: item.id } });
  }

  function pull() {
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        nestedScrollEnabled={inDrawer}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        keyExtractor={({ item }) => item.id}
        renderItem={({ item: { item, bucket } }) => {
          const swipes = canChange(bucket) && isOpen(item);
          return (
            <SwipeToMove enabled={swipes} onSwipe={() => void open("/move", item)}>
              <ItemRow
                item={item}
                color={bucketColor(theme, bucket.colorIndex)}
                now={now}
                bucketName={showBucket ? bucket.name : undefined}
                others={othersFor(item, members, userId)}
                remindsAt={movedReminderAt(
                  item,
                  bucket,
                  snapshot?.reminderSettings,
                  browserTimezone(),
                  now
                )}
                onTick={canChange(bucket) ? () => void toggle(item) : undefined}
                onEdit={canChange(bucket) ? () => void open("/edit", item) : undefined}
                onMove={swipes ? () => void open("/move", item) : undefined}
              />
            </SwipeToMove>
          );
        }}
        refreshControl={
          inDrawer ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={pull}
              tintColor={colors.mutedForeground}
            />
          )
        }
        ListEmptyComponent={
          <Text color="mutedForeground" style={styles.empty}>
            {emptyText}
          </Text>
        }
        contentContainerStyle={styles.content}
      />
      <UndoBar />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Room to scroll the last item clear of the undo message
  content: { flexGrow: 1, paddingBottom: 96 },
  empty: { textAlign: "center", padding: SPACE.large },
});
