import { useMemo } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { listBuckets } from "@heycapy/core/buckets/list";
import { bucketColor } from "@/buckets/color";
import { TODAY, TODAY_LIST } from "@/buckets/constants";
import { countItems, itemsOf, todayItems } from "@/buckets/items";
import { useItemActions } from "@/buckets/ItemActionsProvider";
import { ListDot } from "@/buckets/ListDot";
import { ListRow } from "@/buckets/ListRow";
import { Group } from "@/components/Group";
import { useSettingsPanel } from "@/settings/SettingsPanel";
import { useSync } from "@/sync/SyncProvider";
import { COLORS, SPACE } from "@/theme/constants";

export default function Lists() {
  const router = useRouter();
  const settings = useSettingsPanel();
  const { bottom } = useSafeAreaInsets();
  const { bucket: current } = useLocalSearchParams<{ bucket: string }>();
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

  const show = (list: string) => router.dismissTo({ pathname: "/", params: { bucket: list } });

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
        <ListRow
          label="settings"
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
