import { useEffect } from "react";
import { groupForToday } from "@heycapy/core/items/today";
import { CrossBucketList } from "./CrossBucketList";
import { useTodayItems } from "./useTodayItems";
import type { CrossBucketItems } from "@/lib/items/today";

type TodayViewProps = {
  seed: CrossBucketItems | null;
  onSeedUsed: () => void;
};

export function TodayView({ seed, onSeedUsed }: TodayViewProps) {
  const { data, refetch, patchItem } = useTodayItems(seed);

  useEffect(() => {
    if (seed) onSeedUsed();
  }, [seed, onSeedUsed]);

  return (
    <div className="flex flex-[1_0_auto] flex-col">
      <h2 className="sr-only">today</h2>

      <CrossBucketList
        data={data}
        sections={groupForToday(data?.items ?? [])}
        emptyText="nothing overdue or due today"
        onPatch={(item, patch) => void patchItem(item, patch)}
        onChanged={refetch}
        dueTimeOnly
      />
    </div>
  );
}
