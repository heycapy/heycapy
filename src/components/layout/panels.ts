export const loadSettingsSheet = () => import("./SettingsSheet").then((m) => m.SettingsSheet);
export const loadLookPickerDialog = () =>
  import("./LookPickerDialog").then((m) => m.LookPickerDialog);
export const loadBucketSettings = () =>
  import("@/components/buckets/BucketSettings").then((m) => m.BucketSettings);

export const PANEL_LOADERS = [loadSettingsSheet, loadLookPickerDialog, loadBucketSettings];
