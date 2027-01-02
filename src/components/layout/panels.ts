import { lazyPanel } from "@/components/ui/lazyPanel";

export const settingsSheet = lazyPanel(() =>
  import("./SettingsSheet").then((m) => m.SettingsSheet)
);
export const lookPickerDialog = lazyPanel(() =>
  import("./LookPickerDialog").then((m) => m.LookPickerDialog)
);
export const bucketSettings = lazyPanel(() =>
  import("@/components/buckets/BucketSettings").then((m) => m.BucketSettings)
);

export const PANEL_LOADERS = [
  settingsSheet.preload,
  lookPickerDialog.preload,
  bucketSettings.preload,
];
