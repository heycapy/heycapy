"use client";

import { PANEL_ROWS } from "@/components/ui/constants";
import { useUIStore } from "@/store/ui";
import { useLayoutStore } from "@/store/layout";
import { cn } from "@/lib/utils";
import { HINT } from "./settings-constants";
import { SwitchRow } from "./SwitchRow";

export function FocusSetting() {
  const focusMode = useUIStore((s) => s.focusMode);
  const setFocusMode = useUIStore((s) => s.setFocusMode);
  const closeSidePanel = useLayoutStore((s) => s.closeSidePanel);

  return (
    <div className="flex flex-col gap-2">
      <div className={cn(PANEL_ROWS, "mb-0")}>
        <SwitchRow
          label="focus mode"
          on={focusMode}
          onChange={(on) => {
            setFocusMode(on);
            if (on) closeSidePanel("tweaks");
          }}
        />
      </div>
      <span className={HINT}>just the open bucket, its items and the add button</span>
    </div>
  );
}
