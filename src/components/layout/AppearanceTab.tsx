import { LookPicker } from "./LookPicker";
import { ThemeTabs } from "./ThemeTabs";
import { FocusSetting } from "./FocusSetting";
import { BackgroundSettings } from "./BackgroundSettings";
import { BottomBarSettings } from "./BottomBarSettings";
import { BucketSortSettings } from "./BucketSortSettings";
import { BOX, SECTION } from "./settings-constants";

type AppearanceTabProps = {
  theme: string | undefined;
  setTheme: (t: string) => void;
};

export function AppearanceTab({ theme, setTheme }: AppearanceTabProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className={BOX}>
        <FocusSetting />
      </div>
      <div className={BOX}>
        <BucketSortSettings />
      </div>
      <div className={BOX}>
        <span className={SECTION}>look</span>
        <LookPicker />
      </div>
      <div className={BOX}>
        <span className={SECTION}>bottom bar</span>
        <BottomBarSettings />
      </div>
      <div className={BOX}>
        <span className={SECTION}>background</span>
        <BackgroundSettings />
      </div>
      <div className={BOX}>
        <span className={SECTION}>theme</span>
        <ThemeTabs theme={theme} onPick={setTheme} />
      </div>
    </div>
  );
}
