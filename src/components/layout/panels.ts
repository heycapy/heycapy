export const loadSettingsSheet = () => import("./SettingsSheet").then((m) => m.SettingsSheet);
export const loadArchivedBucketsSheet = () =>
  import("@/components/buckets/ArchivedBucketsSheet").then((m) => m.ArchivedBucketsSheet);
export const loadTrashSheet = () =>
  import("@/components/buckets/TrashSheet").then((m) => m.TrashSheet);
export const loadJoinBucketDialog = () =>
  import("@/components/buckets/JoinBucketDialog").then((m) => m.JoinBucketDialog);
export const loadFeedbackDialog = () => import("./FeedbackDialog").then((m) => m.FeedbackDialog);
export const loadWhatsNewDialog = () => import("./WhatsNewDialog").then((m) => m.WhatsNewDialog);
export const loadLookPickerDialog = () =>
  import("./LookPickerDialog").then((m) => m.LookPickerDialog);
export const loadGuidePanel = () =>
  import("@/components/guide/GuidePanel").then((m) => m.GuidePanel);
export const loadBucketSettings = () =>
  import("@/components/buckets/BucketSettings").then((m) => m.BucketSettings);

export const PANEL_LOADERS = [
  loadSettingsSheet,
  loadArchivedBucketsSheet,
  loadTrashSheet,
  loadJoinBucketDialog,
  loadFeedbackDialog,
  loadWhatsNewDialog,
  loadLookPickerDialog,
  loadGuidePanel,
  loadBucketSettings,
];
