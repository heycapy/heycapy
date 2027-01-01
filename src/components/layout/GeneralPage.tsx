import { BucketSortSettings } from "./BucketSortSettings";
import { ComfortSettings } from "./ComfortSettings";
import { FocusSetting } from "./FocusSetting";
import { HandSettings } from "./HandSettings";

export function GeneralPage() {
  return (
    <>
      <FocusSetting />
      <BucketSortSettings />
      <HandSettings />
      <ComfortSettings />
    </>
  );
}
