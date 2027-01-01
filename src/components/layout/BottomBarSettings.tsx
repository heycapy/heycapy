"use client";

import { OptionGroup } from "@/components/ui/OptionGroup";
import { Toggle } from "@/components/ui/Toggle";
import { useBottomBar, usePreviewAppearance } from "@/components/looks/LookProvider";
import type { BottomBar } from "@/components/looks/constants";
import { setBottomBarAction } from "@/app/(app)/actions";
import { BottomBarPreview } from "./BottomBarPreview";
import { BAR_ADD_OPTIONS, BAR_BUCKET_OPTIONS, HINT, LABEL } from "./settings-constants";
import { useSaveSetting } from "./useSaveSetting";

export function BottomBarSettings() {
  const bar = useBottomBar();
  const preview = usePreviewAppearance();
  const { save } = useSaveSetting();
  const change = (value: Partial<BottomBar>) =>
    save(setBottomBarAction, value, () => preview(value));

  return (
    <div className="flex flex-col gap-4">
      <BottomBarPreview />
      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>bucket</label>
        <OptionGroup
          options={BAR_BUCKET_OPTIONS}
          value={bar.barBucket}
          onChange={(barBucket) => change({ barBucket })}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>add item</label>
        <OptionGroup
          options={BAR_ADD_OPTIONS}
          value={bar.barAdd}
          onChange={(barAdd) => change({ barAdd })}
        />
      </div>
      <div className="flex items-center justify-between">
        <label className={LABEL}>search</label>
        <Toggle
          label="search in the bar"
          value={bar.barSearch}
          onChange={(barSearch) => change({ barSearch })}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className={LABEL}>capy on a phone</label>
          <Toggle
            label="capy on a phone"
            value={bar.barCapy}
            onChange={(barCapy) => change({ barCapy })}
          />
        </div>
        <span className={HINT}>on a computer capy is always in the bar</span>
      </div>
    </div>
  );
}
