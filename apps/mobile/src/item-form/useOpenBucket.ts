import { useLocalSearchParams } from "expo-router";
import { listBuckets } from "@heycapy/core/buckets/list";
import { parseItemsRules } from "@heycapy/core/rules/parse";
import { useSync } from "@/sync/SyncProvider";
import { peopleIn } from "./people";

// The bucket in the address, if this person can change its items
export function useOpenBucket() {
  const { bucket: id } = useLocalSearchParams<{ bucket: string }>();
  const { snapshot, userId } = useSync();
  const bucket = snapshot && listBuckets(snapshot.records, userId).find((b) => b.id === Number(id));
  if (!bucket || parseItemsRules(bucket.itemsRules).readonly) return null;
  return { bucket, people: peopleIn(snapshot.records, bucket.id, userId) };
}
