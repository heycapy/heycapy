import { useRef, useState } from "react";
import { useRouter } from "expo-router";
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import type { SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import type { SyncedItem } from "@heycapy/core/items/list";
import { DEFAULT_REMINDER_BUTTONS as SWIPE_CHOICES } from "@heycapy/core/reminders/constants";
import { movedReminderAt } from "@heycapy/core/reminders/later";
import { browserTimezone } from "@heycapy/core/time/editor";
import { Text } from "@/components/Text";
import { useSync } from "@/sync/SyncProvider";
import { COLORS, SPACE } from "@/theme/constants";
import { bucketColor } from "./color";
import { useItemActions } from "./ItemActionsProvider";
import { ItemRow } from "./ItemRow";
import { canChange, type ListedItem } from "./items";
import { actionLabel, canRemind } from "./later";
import { SwipeToRemind } from "./SwipeToRemind";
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
  const { snapshot, toggle, later, settleItem } = useItemActions();
  // Only one row shows its buttons at a time
  const opened = useRef<SwipeableMethods>(null);
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  async function edit(item: SyncedItem) {
    // The drawer starts from what is kept on the phone
    await settleItem(item.id);
    router.push({ pathname: "/edit", params: { bucket: item.bucketId, item: item.id } });
  }

  function pull() {
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  }

  function closeOpened() {
    opened.current?.close();
    opened.current = null;
  }

  return (
    <View style={styles.screen}>
      <FlatList
        onScrollBeginDrag={closeOpened}
        data={items}
        keyExtractor={({ item }) => item.id}
        renderItem={({ item: { item, bucket } }) => {
          const swipes = canChange(bucket) && canRemind(item);
          return (
            <SwipeToRemind
              choices={SWIPE_CHOICES}
              enabled={swipes}
              onOpen={(row) => {
                if (opened.current !== row) closeOpened();
                opened.current = row;
              }}
              onPick={(choice) => void later(item, choice)}
            >
              <ItemRow
                item={item}
                color={bucketColor(bucket.colorIndex)}
                now={now}
                bucketName={showBucket ? bucket.name : undefined}
                remindsAt={movedReminderAt(
                  item,
                  bucket,
                  snapshot?.reminderSettings,
                  browserTimezone(),
                  now
                )}
                onTick={canChange(bucket) ? () => void toggle(item) : undefined}
                onEdit={canChange(bucket) ? () => void edit(item) : undefined}
                actions={(swipes ? SWIPE_CHOICES : []).map((choice) => ({
                  name: choice,
                  label: actionLabel(choice),
                  onPick: () => void later(item, choice),
                }))}
              />
            </SwipeToRemind>
          );
        }}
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
