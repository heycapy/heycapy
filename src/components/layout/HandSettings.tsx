"use client";

import { OptionGroup } from "@/components/ui/OptionGroup";
import { useHand, usePreviewAppearance } from "@/components/looks/LookProvider";
import { setHandAction } from "@/app/(app)/actions";
import { HAND_OPTIONS, HINT, LABEL } from "./settings-constants";
import { useSaveSetting } from "./useSaveSetting";

export function HandSettings() {
  const hand = useHand();
  const preview = usePreviewAppearance();
  const { save } = useSaveSetting();

  return (
    <div className="flex flex-col gap-1.5">
      <label className={LABEL}>hand</label>
      <OptionGroup
        options={HAND_OPTIONS}
        value={hand}
        onChange={(value) => save(setHandAction, value, () => preview({ hand: value }))}
      />
      <span className={HINT}>
        the side your thumb reaches: the add button, item controls and side panels move to it
      </span>
    </div>
  );
}
