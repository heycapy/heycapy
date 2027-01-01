"use client";

import { OptionGroup } from "@/components/ui/OptionGroup";
import { PANEL_ROWS } from "@/components/ui/constants";
import { useBottomBar, usePreviewAppearance } from "@/components/looks/LookProvider";
import type { BottomBar } from "@/components/looks/constants";
import { setBottomBarAction } from "@/app/(app)/actions";
import { cn } from "@/lib/utils";
import { BottomBarPreview } from "./BottomBarPreview";
import { BAR_ADD_OPTIONS, BAR_BUCKET_OPTIONS, GROUP_LABEL, HINT } from "./settings-constants";
import { SwitchRow } from "./SwitchRow";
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
        <label className={GROUP_LABEL}>bucket</label>
        <OptionGroup
          segmented
          options={BAR_BUCKET_OPTIONS}
          value={bar.barBucket}
          onChange={(barBucket) => change({ barBucket })}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={GROUP_LABEL}>add item</label>
        <OptionGroup
          segmented
          options={BAR_ADD_OPTIONS}
          value={bar.barAdd}
          onChange={(barAdd) => change({ barAdd })}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className={cn(PANEL_ROWS, "mb-0")}>
          <SwitchRow
            label="search"
            name="search in the bar"
            on={bar.barSearch}
            onChange={(barSearch) => change({ barSearch })}
          />
          <SwitchRow
            label="capy on a phone"
            on={bar.barCapy}
            onChange={(barCapy) => change({ barCapy })}
          />
        </div>
        <span className={HINT}>on a computer capy is always in the bar</span>
      </div>
    </div>
  );
}
