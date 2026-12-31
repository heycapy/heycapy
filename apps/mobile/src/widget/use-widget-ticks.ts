import { useEffect, useRef } from "react";
import { listBuckets } from "@heycapy/core/buckets/list";
import { canChange, itemsOf } from "@/buckets/items";
import { useSync } from "@/sync/SyncProvider";
import { onWidgetTick } from "./widget";
import { saveWidgetTicks } from "./widget-ticks";

export function useWidgetTicks() {
  const { snapshot, userId, change } = useSync();
  // One at a time, or the same tick could be saved twice
  const last = useRef(Promise.resolve());

  useEffect(() => {
    if (!snapshot?.downloaded) return;
    const save = () => {
      const buckets = listBuckets(snapshot.records, userId).filter(canChange);
      const items = buckets.flatMap((bucket) => itemsOf(snapshot, bucket, userId));
      const ids = new Set(items.map(({ id }) => id));
      last.current = last.current.then(() => saveWidgetTicks(ids, change)).catch(() => undefined);
    };
    save();
    return onWidgetTick(save);
  }, [snapshot, userId, change]);
}
