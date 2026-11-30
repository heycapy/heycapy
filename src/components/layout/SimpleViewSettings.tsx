"use client";

import { Toggle } from "@/components/ui/Toggle";
import { usePreviewAppearance, useSimpleView } from "@/components/looks/LookProvider";
import { setSimpleViewAction } from "@/app/(app)/actions";
import { HINT, LABEL } from "./settings-constants";
import { useSaveSetting } from "./useSaveSetting";

export function SimpleViewSettings() {
  const simpleView = useSimpleView();
  const preview = usePreviewAppearance();
  const { save } = useSaveSetting();

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label className={LABEL}>simple view</label>
        <Toggle
          label="simple view"
          value={simpleView}
          onChange={(value) =>
            save(setSimpleViewAction, value, () => preview({ simpleView: value }))
          }
        />
      </div>
      <span className={HINT}>
        one list at a time, big buttons, opens on the list you left. no tabs, no today
      </span>
    </div>
  );
}
