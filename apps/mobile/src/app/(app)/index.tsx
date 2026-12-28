import { useEffect, useMemo, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { listBuckets } from "@heycapy/core/buckets/list";
import { parseItemsRules } from "@heycapy/core/rules/parse";
import { BottomBar } from "@/buckets/BottomBar";
import { bucketColor } from "@/buckets/color";
import { ALL_DONE, NO_ITEMS, NOTHING_TODAY, TODAY, TODAY_LIST } from "@/buckets/constants";
import { useItemActions } from "@/buckets/ItemActionsProvider";
import { ItemList } from "@/buckets/ItemList";
import { canChange, countItems, isOpen, itemsOf, todayItems } from "@/buckets/items";
import { ListHeading } from "@/buckets/ListHeading";
import { NoBuckets } from "@/buckets/NoBuckets";
import { useCapyButton } from "@/capy/capy-button";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { ReminderOffer } from "@/reminders/ReminderOffer";
import { useSettingsPanel } from "@/settings/SettingsPanel";
import { firstList, saveLastList } from "@/settings/start-list";
import { RefusedNotice } from "@/sync/RefusedNotice";
import { SyncNotice } from "@/sync/SyncNotice";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import { FONT } from "@/theme/fonts";
import { useTheme } from "@/theme/ThemeProvider";

export default function Home() {
  const { theme } = useTheme();
  const { colors } = theme;
  const router = useRouter();
  const settings = useSettingsPanel();
  const capyShown = useCapyButton();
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
        <View style={styles.header}>
          <Text accessibilityRole="header" style={FONT.pixel}>
            heycapy
          </Text>
          <TextButton label="tweaks" onPress={settings.open} />
        </View>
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
      <ListHeading
        title={bucket?.icon ? `${bucket.icon} ${name}` : name}
        open={open}
        late={late}
        onSettings={
          bucket && (() => router.push({ pathname: "/bucket", params: { bucket: bucket.id } }))
        }
      />
      <SyncNotice />
      <RefusedNotice />
      <ReminderOffer />
      <ItemList
        key={bucket?.id ?? TODAY}
        items={shown}
        now={snapshot.readAt}
        emptyText={emptyText}
        showBucket={!bucket}
      />
      <BottomBar
        listName={name}
        color={bucket ? bucketColor(theme, bucket.colorIndex) : colors.primary}
        onSwitch={() =>
          router.push({ pathname: "/lists", params: { bucket: bucket?.id ?? TODAY } })
        }
        onCapy={capyShown ? () => router.push("/capy") : undefined}
        onAdd={add}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACE.medium,
  },
});
