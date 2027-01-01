"use client";

import { OptionGroup } from "@/components/ui/OptionGroup";
import { useBucketSort, usePreviewAppearance } from "@/components/looks/LookProvider";
import { setBucketSortAction } from "@/app/(app)/actions";
import { BUCKET_SORT_HINTS, BUCKET_SORT_OPTIONS, HINT, GROUP_LABEL } from "./settings-constants";
import { useSaveSetting } from "./useSaveSetting";

export function BucketSortSettings() {
  const sort = useBucketSort();
  const preview = usePreviewAppearance();
  const { save } = useSaveSetting();

  return (
    <div className="flex flex-col gap-1.5">
      <label className={GROUP_LABEL}>bucket order</label>
      <OptionGroup
        segmented
        options={BUCKET_SORT_OPTIONS}
        value={sort}
        onChange={(value) => save(setBucketSortAction, value, () => preview({ bucketSort: value }))}
      />
      <span className={HINT}>{BUCKET_SORT_HINTS[sort]}. only you see this order</span>
      <span className={HINT}>
        dragging a bucket on a to z or oldest switches you to custom, from the order you see
      </span>
    </div>
  );
}
