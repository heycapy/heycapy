import { useCallback, useMemo, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { listBuckets } from "@heycapy/core/buckets/list";
import { listOldBuckets } from "@heycapy/core/buckets/old";
import { bucketColor } from "@/buckets/color";
import { OLD_BUCKETS, TODAY, TODAY_LIST } from "@/buckets/constants";
import { countItems, itemsOf, todayItems } from "@/buckets/items";
import { useItemActions } from "@/buckets/ItemActionsProvider";
import { ListDot } from "@/buckets/ListDot";
import { ListRow } from "@/buckets/ListRow";
import { OldBuckets } from "@/buckets/OldBuckets";
import { Group } from "@/components/Group";
import { useSettingsPanel } from "@/settings/SettingsPanel";
import { useSync } from "@/sync/SyncProvider";
import { COLORS, SPACE } from "@/theme/constants";

export default function Lists() {
  const router = useRouter();
  const settings = useSettingsPanel();
  const { bottom } = useSafeAreaInsets();
  const { bucket: current, page } = useLocalSearchParams<{ bucket: string; page?: "old" }>();
  const [showsOld, setShowsOld] = useState(page === "old");
  const hideOld = useCallback(() => setShowsOld(false), []);
  const { userId } = useSync();
  const { snapshot } = useItemActions();
  const { today, buckets } = useMemo(() => {
    if (!snapshot) return { today: 0, buckets: [] };
    const all = listBuckets(snapshot.records, userId);
    return {
      today: todayItems(snapshot, all, userId).length,
      buckets: all.map((bucket) => ({
        bucket,
        open: countItems(itemsOf(snapshot, bucket, userId), snapshot.readAt).open,
      })),
    };
  }, [snapshot, userId]);

  const old = useMemo(
    () => (snapshot ? listOldBuckets(snapshot.records, userId) : []),
    [snapshot, userId]
  );

  const show = (list: string) => router.dismissTo({ pathname: "/", params: { bucket: list } });

  if (showsOld) {
    return (
      <ScrollView
        key="old"
        nestedScrollEnabled
        contentContainerStyle={{ paddingTop: SPACE.medium, paddingBottom: bottom + SPACE.large }}
      >
        <OldBuckets buckets={old} onBack={hideOld} onClose={() => router.back()} />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      nestedScrollEnabled
      contentContainerStyle={[styles.content, { paddingBottom: bottom + SPACE.large }]}
    >
      <Group>
        <ListRow
          label={TODAY_LIST}
          mark={<ListDot color={COLORS.primary} />}
          count={today}
          open={current === TODAY}
          onPress={() => show(TODAY)}
        />
      </Group>
      {buckets.length > 0 && (
        <Group>
          {buckets.map(({ bucket, open }) => (
            <ListRow
              key={bucket.id}
              label={bucket.icon ? `${bucket.icon} ${bucket.name}` : bucket.name}
              mark={<ListDot color={bucketColor(bucket.colorIndex)} />}
              count={open}
              open={current === String(bucket.id)}
              onPress={() => show(String(bucket.id))}
            />
          ))}
        </Group>
      )}
      <Group>
        {old.length > 0 && (
          <ListRow label={OLD_BUCKETS} count={old.length} page onPress={() => setShowsOld(true)} />
        )}
        <ListRow
          label="tweaks"
          onPress={() => {
            router.back();
            settings.open();
          }}
        />
      </Group>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: SPACE.medium, paddingHorizontal: SPACE.medium, paddingTop: SPACE.large + 4 },
});
