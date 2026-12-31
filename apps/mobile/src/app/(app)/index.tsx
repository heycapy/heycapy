import { useEffect, useMemo, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { listBuckets } from "@heycapy/core/buckets/list";
import { parseItemsRules } from "@heycapy/core/rules/parse";
import { useBucketPanel } from "@/bucket-settings/BucketPanel";
import { BottomBar } from "@/buckets/BottomBar";
import { bucketColor } from "@/buckets/color";
import { ALL_DONE, NO_ITEMS, NOTHING_TODAY, TODAY, TODAY_LIST } from "@/buckets/constants";
import { useItemActions } from "@/buckets/ItemActionsProvider";
import { HomeTools } from "@/buckets/HomeTools";
import { ItemList } from "@/buckets/ItemList";
import { canChange, countItems, isOpen, itemsOf, todayItems } from "@/buckets/items";
import { ListHeading } from "@/buckets/ListHeading";
import { MovingPaper } from "@/buckets/MovingPaper";
import { NoBuckets } from "@/buckets/NoBuckets";
import { usePaper } from "@/buckets/paper";
import { Text } from "@/components/Text";
import { ReminderOffer } from "@/reminders/ReminderOffer";
import { firstList, saveLastList } from "@/settings/start-list";
import { RefusedNotice } from "@/sync/RefusedNotice";
import { SyncNotice } from "@/sync/SyncNotice";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import { FONT } from "@/theme/fonts";
import { useTheme } from "@/theme/ThemeProvider";

export default function Home() {
  const { theme } = useTheme();
  const paper = usePaper();
  const listTop = useSharedValue(0);
  const scrolled = useSharedValue(0);
  const { colors } = theme;
  const router = useRouter();
  const bucketPanel = useBucketPanel();
  const { userId } = useSync();
  const { snapshot } = useItemActions();
  // In the address, so a tapped reminder can open its bucket. Anything else is the today list
  const [startId] = useState(firstList);
  const { bucket: openId = startId } = useLocalSearchParams<{ bucket?: string }>();
  const buckets = useMemo(
    () => (snapshot ? listBuckets(snapshot.records, userId) : []),
    [snapshot, userId]
  );
  const bucket = buckets.find((b) => String(b.id) === openId);

  const shownList = buckets.length > 0 ? String(bucket?.id ?? TODAY) : undefined;
  useEffect(() => {
    if (shownList) saveLastList(shownList);
  }, [shownList]);

  const [lastId, setLastId] = useState<number>();
  if (bucket && bucket.id !== lastId) setLastId(bucket.id);
  const writable = buckets.filter(canChange);
  const addTo = bucket
    ? writable.find((b) => b.id === bucket.id)
    : (writable.find((b) => b.id === lastId) ?? writable[0]);

  const items = useMemo(() => {
    if (!snapshot) return [];
    if (!bucket) return todayItems(snapshot, buckets, userId);
    return itemsOf(snapshot, bucket, userId).map((item) => ({ item, bucket }));
  }, [snapshot, bucket, buckets, userId]);

  if (!snapshot || buckets.length === 0) {
    return (
      <SafeAreaView style={styles.screen}>
        <HomeTools />
        <Text accessibilityRole="header" style={[FONT.pixel, styles.name]}>
          heycapy
        </Text>
        <RefusedNotice />
        <NoBuckets />
      </SafeAreaView>
    );
  }

  const hidesDone = bucket && parseItemsRules(bucket.itemsRules).showCompleted === false;
  const shown = hidesDone ? items.filter(({ item }) => isOpen(item)) : items;
  const emptyText = !bucket ? NOTHING_TODAY : items.length > 0 ? ALL_DONE : NO_ITEMS;
  const name = bucket?.name ?? TODAY_LIST;
  const { open, late } = countItems(
    items.map(({ item }) => item),
    snapshot.readAt
  );

  const add =
    addTo &&
    (() =>
      router.push({
        pathname: "/add",
        params: { bucket: addTo.id, ...(!bucket && { from: TODAY }) },
      }));

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      {paper && <MovingPaper paper={paper} top={listTop} offset={scrolled} />}
      <ListHeading
        title={bucket?.icon ? `${bucket.icon} ${name}` : name}
        open={open}
        late={late}
        paper={paper}
        onSettings={bucket && (() => bucketPanel.open(bucket.id))}
      />
      <SyncNotice />
      <RefusedNotice />
      <ReminderOffer />
      <View style={styles.list} onLayout={({ nativeEvent }) => listTop.set(nativeEvent.layout.y)}>
        <ItemList
          key={bucket?.id ?? TODAY}
          items={shown}
          now={snapshot.readAt}
          emptyText={emptyText}
          showBucket={!bucket}
          inToday={!bucket}
          bucket={bucket}
          paper={paper}
          scrolled={scrolled}
        />
      </View>
      <BottomBar
        listName={name}
        color={bucket ? bucketColor(theme, bucket.colorIndex) : colors.primary}
        onSwitch={() =>
          router.push({ pathname: "/lists", params: { bucket: bucket?.id ?? TODAY } })
        }
        onSearch={() => router.push("/search")}
        onCapy={() => router.push("/capy")}
        onAdd={add}
        canAdd={!!add}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { flex: 1 },
  name: { paddingHorizontal: SPACE.medium + 4 },
});
