import { useCallback, useMemo, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { listBuckets } from "@heycapy/core/buckets/list";
import { listOldBuckets } from "@heycapy/core/buckets/old";
import { bucketColor } from "@/buckets/color";
import {
  ARRANGE_BUCKETS,
  JOIN_BUCKET,
  NEW_BUCKET,
  OLD_BUCKETS,
  TODAY,
  TODAY_LIST,
} from "@/buckets/constants";
import { countItems, itemsOf, todayItems } from "@/buckets/items";
import { useItemActions } from "@/buckets/ItemActionsProvider";
import { JoinBucket } from "@/buckets/JoinBucket";
import { ListDot } from "@/buckets/ListDot";
import { ListRow } from "@/buckets/ListRow";
import { NewBucket } from "@/buckets/NewBucket";
import { OldBuckets } from "@/buckets/OldBuckets";
import { Group } from "@/components/Group";
import { useSettingsPanel } from "@/settings/SettingsPanel";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import { useTheme } from "@/theme/ThemeProvider";

type Page = "new" | "old" | "join";

export default function Lists() {
  const { theme } = useTheme();
  const { colors } = theme;
  const router = useRouter();
  const settings = useSettingsPanel();
  const { bottom } = useSafeAreaInsets();
  const { bucket: current, page: first } = useLocalSearchParams<{ bucket: string; page?: Page }>();
  const [page, setPage] = useState(first);
  const back = useCallback(() => setPage(undefined), []);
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

  if (page) {
    const pageProps = { onBack: back, onClose: () => router.back() };
    return (
      <ScrollView
        key={page}
        nestedScrollEnabled
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: SPACE.medium, paddingBottom: bottom + SPACE.large }}
      >
        {page === "new" && <NewBucket onMade={(id) => show(String(id))} {...pageProps} />}
        {page === "old" && <OldBuckets buckets={old} {...pageProps} />}
        {page === "join" && <JoinBucket onJoined={(id) => show(String(id))} {...pageProps} />}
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
          mark={<ListDot color={colors.primary} />}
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
              mark={<ListDot color={bucketColor(theme, bucket.colorIndex)} />}
              count={open}
              open={current === String(bucket.id)}
              onPress={() => show(String(bucket.id))}
            />
          ))}
        </Group>
      )}
      <Group>
        <ListRow label={NEW_BUCKET} page onPress={() => setPage("new")} />
        <ListRow label={JOIN_BUCKET} page onPress={() => setPage("join")} />
        {buckets.length > 1 && (
          <ListRow label={ARRANGE_BUCKETS} page onPress={() => router.push("/arrange")} />
        )}
        {old.length > 0 && (
          <ListRow label={OLD_BUCKETS} count={old.length} page onPress={() => setPage("old")} />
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
