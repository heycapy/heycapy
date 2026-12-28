import { Alert } from "react-native";
import { z } from "zod";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { SORT_NAMES } from "@/bucket-settings/constants";
import { useServerCall } from "@/server/useServerCall";
import { useSync } from "@/sync/SyncProvider";
import { placesFor } from "./arrange";
import { CHANGE_FAILED, KEEP_SORT, NOT_ARRANGED, OWN_ORDER, USE_OWN_ORDER } from "./constants";
import { canChange, itemsOf, sortOf, type ListedItem } from "./items";
import { useArranging } from "./useArranging";

const askForOwnOrder = (bucket: SyncedBucket) =>
  new Promise<boolean>((answer) => {
    Alert.alert(
      OWN_ORDER,
      `${bucket.name} is sorted by ${SORT_NAMES[sortOf(bucket)]}, so items can't stay where you put them.`,
      [
        { text: KEEP_SORT, style: "cancel", onPress: () => answer(false) },
        { text: USE_OWN_ORDER, onPress: () => answer(true) },
      ],
      { cancelable: true, onDismiss: () => answer(false) }
    );
  });

// The items in the order they were dragged into. Without `drop` they can't be: a list of more than
// one bucket, one to only look at, or one whose sorting is up to someone else
export function useItemOrder(items: ListedItem[], bucket: SyncedBucket | undefined) {
  const { snapshot, userId, change, refresh } = useSync();
  const call = useServerCall();

  async function save(order: string[], id: string) {
    if (!bucket || !snapshot) return;
    const own = sortOf(bucket) === "manual";
    if (!own) {
      if (!(await askForOwnOrder(bucket))) return;
      const body: BucketSettingsPatch = { sortBy: "manual" };
      const path = `buckets/${bucket.id}`;
      const result = await call({ path, method: "PATCH", body, answer: z.undefined() });
      if (!result.ok) return Alert.alert(NOT_ARRANGED, result.error);
    }
    const places = own
      ? [{ id, after: order[order.indexOf(id) - 1] ?? null }]
      : placesFor(
          itemsOf(snapshot, bucket, userId, "manual").map((item) => item.id),
          order
        );
    for (const place of places) {
      if (!(await change({ type: "item.place", ...place }))) {
        Alert.alert(CHANGE_FAILED);
        break;
      }
    }
    if (!own) await refresh();
  }

  const { order, onMove, onDrop } = useArranging(
    items.map(({ item }) => item.id),
    save
  );
  const byId = new Map(items.map((listed) => [listed.item.id, listed]));
  const movable =
    !!bucket && canChange(bucket) && (sortOf(bucket) === "manual" || bucket.userId === userId);

  return {
    ordered: order.flatMap((id) => byId.get(id) ?? []),
    drop: movable
      ? (id: string, to: number) => {
          onMove(id, to);
          onDrop(id);
        }
      : undefined,
  };
}
