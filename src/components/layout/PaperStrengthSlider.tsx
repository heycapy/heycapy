"use client";

import { useId } from "react";
import {
  useDragPaperStrength,
  usePaperStrength,
  usePreviewAppearance,
} from "@/components/looks/LookProvider";
import { setPaperStrengthAction } from "@/app/(app)/actions";
import { PAPER_STRENGTH } from "@/constants";
import { GROUP_LABEL } from "./settings-constants";
import { useSaveSetting } from "./useSaveSetting";

export function PaperStrengthSlider() {
  const id = useId();
  const strength = usePaperStrength();
  const drag = useDragPaperStrength();
  const preview = usePreviewAppearance();
  const { save } = useSaveSetting();

  function keep(value: number) {
    save(setPaperStrengthAction, value, () => {
      preview({ paperStrength: value });
      drag(null);
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between">
        <label htmlFor={id} className={GROUP_LABEL}>
          strength
        </label>
        <span className={GROUP_LABEL}>{strength}%</span>
      </div>
      <input
        id={id}
        type="range"
        min={PAPER_STRENGTH.min}
        max={PAPER_STRENGTH.max}
        step={PAPER_STRENGTH.step}
        value={strength}
        onChange={(event) => drag(Number(event.target.value))}
        onPointerUp={(event) => keep(Number(event.currentTarget.value))}
        onKeyUp={(event) => keep(Number(event.currentTarget.value))}
        className="accent-primary focus-visible:ring-ring h-8 w-full cursor-pointer outline-none focus-visible:ring-2"
      />
    </div>
  );
}
