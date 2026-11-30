import { HandSettings } from "./HandSettings";
import { SimpleViewSettings } from "./SimpleViewSettings";
import { ComfortSettings } from "./ComfortSettings";
import { BOX, SECTION } from "./settings-constants";

export function AccessibilityTab() {
  return (
    <div className="flex flex-col gap-3">
      <div className={BOX}>
        <HandSettings />
      </div>
      <div className={BOX}>
        <SimpleViewSettings />
      </div>
      <div className={BOX}>
        <span className={SECTION}>comfort</span>
        <ComfortSettings />
      </div>
    </div>
  );
}
