"use client";

import { OptionGroup } from "@/components/ui/OptionGroup";
import { PANEL_ROWS } from "@/components/ui/constants";
import {
  usePreviewAppearance,
  useReduceMotion,
  useTextSize,
  useTickSound,
} from "@/components/looks/LookProvider";
import { setReduceMotionAction, setTextSizeAction, setTickSoundAction } from "@/app/(app)/actions";
import { cn } from "@/lib/utils";
import { SwitchRow } from "./SwitchRow";
import { playTickSound } from "@/lib/sounds/tick";
import { GROUP_LABEL, HINT, TEXT_SIZE_OPTIONS, TICK_SOUND_OPTIONS } from "./settings-constants";
import { useSaveSetting } from "./useSaveSetting";

export function ComfortSettings() {
  const textSize = useTextSize();
  const reduceMotion = useReduceMotion();
  const tickSound = useTickSound();
  const preview = usePreviewAppearance();
  const { pending, save } = useSaveSetting();

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label className={GROUP_LABEL}>text size</label>
        <OptionGroup
          segmented
          options={TEXT_SIZE_OPTIONS}
          value={textSize}
          onChange={(value) => save(setTextSizeAction, value)}
          disabled={pending}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className={cn(PANEL_ROWS, "mb-0")}>
          <SwitchRow
            label="reduce motion"
            on={reduceMotion}
            onChange={(value) =>
              save(setReduceMotionAction, value, () => preview({ reduceMotion: value }))
            }
          />
        </div>
        <span className={HINT}>no sliding, fading or popping</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={GROUP_LABEL}>tick sound</label>
        <OptionGroup
          options={TICK_SOUND_OPTIONS}
          value={tickSound}
          onChange={(sound) => {
            playTickSound(sound);
            save(setTickSoundAction, sound);
          }}
          disabled={pending}
        />
      </div>
    </>
  );
}
