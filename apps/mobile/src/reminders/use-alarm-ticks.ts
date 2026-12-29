import { useEffect, useRef } from "react";
import { listBuckets } from "@heycapy/core/buckets/list";
import { openItems } from "@/buckets/items";
import { useSync } from "@/sync/SyncProvider";
import { saveTicks } from "./alarm-ticks";
import { onTick } from "./alarms";

export function useAlarmTicks(onFailed: () => void) {
  const { snapshot, userId, change } = useSync();
  // One at a time, or the same tick could be saved twice
  const last = useRef(Promise.resolve());

  useEffect(() => {
    if (!snapshot?.downloaded) return;
    const save = () => {
      const buckets = listBuckets(snapshot.records, userId);
      const open = new Set(openItems(snapshot, buckets, userId).map(({ item }) => item.id));
      last.current = last.current.then(() => saveTicks(open, change)).catch(onFailed);
    };
    save();
    return onTick(save);
  }, [snapshot, userId, change, onFailed]);
}
