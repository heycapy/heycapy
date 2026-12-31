import { useMemo, useRef, useState } from "react";
import { useRouter } from "expo-router";
import { Keyboard, RefreshControl, StyleSheet, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import type { SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { SyncedItem } from "@heycapy/core/items/list";
import { movedReminderAt } from "@heycapy/core/reminders/later";
import { parseFields } from "@heycapy/core/rules/parse";
import { browserTimezone } from "@heycapy/core/time/editor";
import { DragList } from "@/components/DragList";
import { Text } from "@/components/Text";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import { useTheme } from "@/theme/ThemeProvider";
import { bucketColor } from "./color";
import { TODAY_SORTED, TODAY_SORTED_MS } from "./constants";
import { useItemActions } from "./ItemActionsProvider";
import { ItemRow } from "./ItemRow";
import { canChange, isOpen, type ListedItem } from "./items";
import { membersByBucket, othersFor } from "./others";
import { shownFields } from "./shown-fields";
import type { Paper } from "./paper";
import { SwipeRow } from "./SwipeRow";
import { UndoBar } from "./UndoBar";
import { useBriefly } from "./useBriefly";
import { useItemOrder } from "./useItemOrder";

type ItemListProps = {
  items: ListedItem[];
  now: Date;
  emptyText: string;
  // For a list of more than one bucket
  showBucket?: boolean;
  inToday?: boolean;
  // The one all items are in, to hold and drag them into another order
  bucket?: SyncedBucket;
  // Pulling down moves the drawer there, so it can't refresh
  inDrawer?: boolean;
  // What the rows are written on
  paper?: Paper | null;
  scrolled?: SharedValue<number>;
};

export function ItemList({
  items,
  now,
  emptyText,
  showBucket = false,
  inToday = false,
  bucket: only,
  inDrawer = false,
  paper = null,
  scrolled,
}: ItemListProps) {
  const { theme } = useTheme();
  const { colors } = theme;
  const { refresh, userId } = useSync();
  const { snapshot, toggle, remove, settleItem } = useItemActions();
  const { ordered, drop } = useItemOrder(items, only);
  const sorted = useBriefly(TODAY_SORTED_MS);
  const router = useRouter();
  const members = useMemo(() => membersByBucket(snapshot?.records ?? []), [snapshot?.records]);
  const fields = useMemo(() => {
    const buckets = new Map(items.map(({ bucket }) => [bucket.id, bucket]));
    return new Map([...buckets].map(([id, { fieldSchema }]) => [id, parseFields(fieldSchema)]));
  }, [items]);
  const swiped = useRef<SwipeableMethods>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Only one at a time shows its delete
  function closeSwiped(next: SwipeableMethods | null = null) {
    if (swiped.current !== next) swiped.current?.close();
    swiped.current = next;
  }

  async function open(pathname: "/edit" | "/move", item: SyncedItem) {
    Keyboard.dismiss();
    closeSwiped();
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
      <DragList
        data={ordered}
        keyOf={({ item }) => item.id}
        onDrop={drop}
        onHold={inToday ? sorted.show : undefined}
        scrolled={scrolled}
        nestedScrollEnabled={inDrawer}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScrollBeginDrag={() => closeSwiped()}
        renderRow={({ item, bucket }, index) => {
          const changes = canChange(bucket);
          const onMove = changes && isOpen(item) ? () => void open("/move", item) : undefined;
          const onDelete = changes ? () => void remove(item) : undefined;
          return (
            <SwipeRow onSwipe={closeSwiped} onMove={onMove} onDelete={onDelete}>
              <ItemRow
                item={item}
                paper={paper}
                color={bucketColor(theme, bucket.colorIndex)}
                now={now}
                bucketName={showBucket ? bucket.name : undefined}
                inToday={inToday}
                others={othersFor(item, members, userId)}
                fields={shownFields(
                  fields.get(bucket.id) ?? [],
                  item.properties,
                  browserTimezone()
                )}
                remindsAt={movedReminderAt(
                  item,
                  bucket,
                  snapshot?.reminderSettings,
                  browserTimezone(),
                  now
                )}
                line={index < ordered.length - 1}
                onTick={changes ? () => void toggle(item) : undefined}
                onEdit={changes ? () => void open("/edit", item) : undefined}
                onMove={onMove}
                onDelete={onDelete}
                onUp={drop && index > 0 ? () => drop(item.id, index - 1) : undefined}
                onDown={
                  drop && index < ordered.length - 1 ? () => drop(item.id, index + 1) : undefined
                }
              />
            </SwipeRow>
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
      <UndoBar hint={sorted.shown ? TODAY_SORTED : undefined} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Room to scroll the last item clear of the undo message
  content: { flexGrow: 1, paddingBottom: 96 },
  empty: { textAlign: "center", padding: SPACE.large },
});
