"use client";

import { OptionGroup } from "@/components/ui/OptionGroup";
import {
  useListBackground,
  useListCover,
  usePreviewAppearance,
} from "@/components/looks/LookProvider";
import { setListBackgroundAction, setListCoverAction } from "@/app/(app)/actions";
import { LIST_BACKGROUND } from "@/constants";
import {
  GROUP_LABEL,
  HINT,
  LIST_BACKGROUND_OPTIONS,
  LIST_COVER_OPTIONS,
} from "./settings-constants";
import { useSaveSetting } from "./useSaveSetting";

export function BackgroundSettings() {
  const background = useListBackground();
  const cover = useListCover();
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
      {background !== LIST_BACKGROUND.none && (
        <div role="group" aria-label="behind your text" className="flex flex-col gap-1.5">
          <label className={GROUP_LABEL}>behind your text</label>
          <OptionGroup
            segmented
            options={LIST_COVER_OPTIONS}
            value={cover}
            onChange={(value) =>
              save(setListCoverAction, value, () => preview({ listCover: value }))
            }
          />
          <span className={HINT}>softer or solid keeps your writing easy to read</span>
        </div>
      )}
    </>
  );
}
