import { useLocalSearchParams, useRouter } from "expo-router";
import { Alert } from "react-native";
import { listBuckets, type SyncedBucket } from "@heycapy/core/buckets/list";
import { ArrangeList } from "@/buckets/ArrangeList";
import { bucketOrderCall } from "@/buckets/arrange";
import { bucketColor } from "@/buckets/color";
import { ARRANGE_BUCKETS, ARRANGE_ITEMS, CHANGE_FAILED, NOT_ARRANGED } from "@/buckets/constants";
import { useItemActions } from "@/buckets/ItemActionsProvider";
import { isOpen, itemsOf } from "@/buckets/items";
import { ListDot } from "@/buckets/ListDot";
import { BUCKET_GONE } from "@/item-form/constants";
import { GoneNotice } from "@/item-form/GoneNotice";
import { useServerCall } from "@/server/useServerCall";
import { useSync } from "@/sync/SyncProvider";
import { useTheme } from "@/theme/ThemeProvider";

// The items of the bucket in the address, or without one the buckets themselves
export default function ArrangePage() {
  const router = useRouter();
  const { bucket: id } = useLocalSearchParams<{ bucket?: string }>();
  const { userId } = useSync();
  const { snapshot } = useItemActions();
  if (!snapshot) return null;
  const buckets = listBuckets(snapshot.records, userId);
  if (id === undefined) return <ArrangeBuckets buckets={buckets} />;
  const bucket = buckets.find((each) => String(each.id) === id);
  return bucket ? (
    <ArrangeItems bucket={bucket} />
  ) : (
    <GoneNotice text={BUCKET_GONE} onClose={() => router.back()} />
  );
}

function ArrangeBuckets({ buckets }: { buckets: SyncedBucket[] }) {
  const router = useRouter();
  const { theme } = useTheme();
  const { refresh } = useSync();
  const call = useServerCall();

  async function save(order: string[]) {
    const result = await call(bucketOrderCall(order.map(Number)));
    if (result.ok) await refresh();
    else Alert.alert(NOT_ARRANGED, result.error);
  }

  return (
    <ArrangeList
      title={ARRANGE_BUCKETS}
      rows={buckets.map(({ id, name, icon, colorIndex }) => ({
        id: String(id),
        name: icon ? `${icon} ${name}` : name,
        mark: <ListDot color={bucketColor(theme, colorIndex)} />,
      }))}
      onSave={save}
      onClose={() => router.back()}
    />
  );
}

function ArrangeItems({ bucket }: { bucket: SyncedBucket }) {
  const router = useRouter();
  const { userId, change } = useSync();
  const { snapshot } = useItemActions();
  const items = snapshot ? itemsOf(snapshot, bucket, userId).filter(isOpen) : [];

  async function save(order: string[], id: string) {
    const after = order[order.indexOf(id) - 1] ?? null;
    if (!(await change({ type: "item.place", id, after }))) Alert.alert(CHANGE_FAILED);
  }

  return (
    <ArrangeList
      title={ARRANGE_ITEMS}
      rows={items.map(({ id, title }) => ({ id, name: title }))}
      onSave={save}
      onClose={() => router.dismissTo({ pathname: "/", params: { bucket: String(bucket.id) } })}
    />
  );
}
