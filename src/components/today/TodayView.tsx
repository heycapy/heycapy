import { useEffect } from "react";
import { groupForToday } from "@heycapy/core/items/today";
import { BucketHeading } from "@/components/buckets/BucketHeading";
import { countOpen } from "@/components/buckets/bucket-counts";
import { useUIStore } from "@/store/ui";
import { CrossBucketList } from "./CrossBucketList";
import { useTodayItems } from "./useTodayItems";
import type { CrossBucketItems } from "@/lib/items/today";

type TodayViewProps = {
  seed: CrossBucketItems | null;
  onSeedUsed: () => void;
};

export function TodayView({ seed, onSeedUsed }: TodayViewProps) {
  const { data, refetch, patchItem } = useTodayItems(seed);
  const focusMode = useUIStore((s) => s.focusMode);
  const sections = groupForToday(data?.items ?? []);

  useEffect(() => {
    if (seed) onSeedUsed();
  }, [seed, onSeedUsed]);

  return (
    <div className="flex flex-[1_0_auto] flex-col">
      {focusMode ? (
        <h2 className="sr-only">today</h2>
      ) : (
        <BucketHeading title="today" count={data && countOpen(sections.flatMap((s) => s.items))} />
      )}

      <CrossBucketList
        data={data}
        sections={sections}
        emptyText="nothing overdue or due today"
        onPatch={(item, patch) => void patchItem(item, patch)}
        onChanged={refetch}
        dueTimeOnly
      />
    </div>
  );
}
