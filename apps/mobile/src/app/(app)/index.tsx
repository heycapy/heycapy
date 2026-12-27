import { useMemo } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { listBuckets } from "@heycapy/core/buckets/list";
import { BucketItems } from "@/buckets/BucketItems";
import { BucketTabs } from "@/buckets/BucketTabs";
import { NoBuckets } from "@/buckets/NoBuckets";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { ReminderOffer } from "@/reminders/ReminderOffer";
import { RefusedNotice } from "@/sync/RefusedNotice";
import { SyncNotice } from "@/sync/SyncNotice";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import { FONT } from "@/theme/fonts";

export default function Home() {
  const router = useRouter();
  const { snapshot, userId } = useSync();
  // In the address, so a tapped reminder can open its bucket
  const { bucket: openId } = useLocalSearchParams<{ bucket?: string }>();
  const buckets = useMemo(
    () => (snapshot ? listBuckets(snapshot.records, userId) : []),
    [snapshot, userId]
  );
  const open = buckets.find((b) => b.id === Number(openId)) ?? buckets[0];

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={FONT.pixel}>
          heycapy
        </Text>
        <TextButton label="settings" onPress={() => router.push("/settings")} />
      </View>
      {snapshot && open ? (
        <>
          <BucketTabs
            buckets={buckets}
            openId={open.id}
            onOpen={(id) => router.setParams({ bucket: String(id) })}
          />
          <SyncNotice />
          <RefusedNotice />
          <ReminderOffer />
          <BucketItems key={open.id} bucket={open} snapshot={snapshot} />
        </>
      ) : (
        <>
          <RefusedNotice />
          <NoBuckets />
        </>
      )}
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
