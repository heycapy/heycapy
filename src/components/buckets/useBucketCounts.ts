import { useEffect, useState } from "react";
import { getOpenItemsAction } from "@/app/(app)/actions";
import { useUIStore } from "@/store/ui";
import { reach } from "@/hooks/connectivity";
import { countBuckets, type BucketCounts } from "./bucket-counts";

export function useBucketCounts(): BucketCounts | null {
  const refreshTick = useUIStore((s) => s.refreshTick);
  const itemsLoaded = useUIStore((s) => s.itemsLoaded);
  const [counts, setCounts] = useState<BucketCounts | null>(null);

  useEffect(() => {
    if (itemsLoaded === 0) return;
    let current = true;
    void reach(getOpenItemsAction()).then((result) => {
      if (current && result?.ok) setCounts(countBuckets(result.items));
    });
    return () => {
      current = false;
    };
  }, [refreshTick, itemsLoaded]);

  return counts;
}
