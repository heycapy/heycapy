"use client";

import { OptionGroup } from "@/components/ui/OptionGroup";
import { useListBackground, usePreviewAppearance } from "@/components/looks/LookProvider";
import { setListBackgroundAction } from "@/app/(app)/actions";
import { LIST_BACKGROUND } from "@/constants";
import { GROUP_LABEL, HINT, LIST_BACKGROUND_OPTIONS } from "./settings-constants";
import { PaperStrengthSlider } from "./PaperStrengthSlider";
import { useSaveSetting } from "./useSaveSetting";

export function BackgroundSettings() {
  const background = useListBackground();
  const preview = usePreviewAppearance();
  const { save } = useSaveSetting();

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label className={GROUP_LABEL}>background</label>
        <OptionGroup
          segmented
          options={LIST_BACKGROUND_OPTIONS}
          value={background}
          onChange={(value) =>
            save(setListBackgroundAction, value, () => preview({ listBackground: value }))
          }
        />
        <span className={HINT}>behind your items, like the paper of a notebook</span>
      </div>
      {background !== LIST_BACKGROUND.none && <PaperStrengthSlider />}
    </>
  );
}
