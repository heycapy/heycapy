import { useRouter } from "expo-router";
import { Alert } from "react-native";
import { listBuckets } from "@heycapy/core/buckets/list";
import { ArrangeList } from "@/buckets/ArrangeList";
import { bucketOrderCall } from "@/buckets/arrange";
import { bucketColor } from "@/buckets/color";
import { ARRANGE_BUCKETS, NOT_ARRANGED } from "@/buckets/constants";
import { ListDot } from "@/buckets/ListDot";
import { useServerCall } from "@/server/useServerCall";
import { useSync } from "@/sync/SyncProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function ArrangeBuckets() {
  const router = useRouter();
  const { theme } = useTheme();
  const { snapshot, userId, refresh } = useSync();
  const call = useServerCall();
  if (!snapshot) return null;

  async function save(order: string[]) {
    const result = await call(bucketOrderCall(order.map(Number)));
    if (result.ok) await refresh();
    else Alert.alert(NOT_ARRANGED, result.error);
  }

  return (
    <ArrangeList
      title={ARRANGE_BUCKETS}
      rows={listBuckets(snapshot.records, userId).map(({ id, name, icon, colorIndex }) => ({
        id: String(id),
        name: icon ? `${icon} ${name}` : name,
        mark: <ListDot color={bucketColor(theme, colorIndex)} />,
      }))}
      onSave={save}
      onClose={() => router.back()}
    />
  );
}
