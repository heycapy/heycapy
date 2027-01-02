import type {
  BAR_ADDS,
  BAR_BUCKETS,
  BUCKET_SORTS,
  CONTROL_SIZES,
  HANDS,
  LIST_BACKGROUNDS,
  LIST_COVERS,
  LOOKS,
  TEXT_SIZES,
  TICK_SOUNDS,
} from "@/constants";
import type { IconSetId } from "@/components/ui/icon-sets";

export type Look = (typeof LOOKS)[number];
export type ControlSize = (typeof CONTROL_SIZES)[number];
export type TickSound = (typeof TICK_SOUNDS)[number];
export type TextSize = (typeof TEXT_SIZES)[number];
export type ListBackground = (typeof LIST_BACKGROUNDS)[number];
export type ListCover = (typeof LIST_COVERS)[number];
export type Hand = (typeof HANDS)[number];
export type BottomBar = {
  barBucket: (typeof BAR_BUCKETS)[number];
  barAdd: (typeof BAR_ADDS)[number];
  barSearch: boolean;
  barCapy: boolean;
};
export type BucketSort = (typeof BUCKET_SORTS)[number];

// A look is a bundle of parts; components read a part, never the look's name
export type LookParts = {
  iconSet: IconSetId;
  tickBox: "pixel" | "round";
  textButton: "bracketed" | "plain";
  panelHeader: "inverted" | "plain";
  listFrame: "framed" | "bare";
  optionButton: "raised" | "flat";
  toggle: "buttons" | "switch";
  footer: "bar" | "floating";
};

export const LOOK_PARTS: Record<Look, LookParts> = {
  original: {
    iconSet: "pixel",
    tickBox: "pixel",
    textButton: "bracketed",
    panelHeader: "inverted",
    listFrame: "bare",
    optionButton: "raised",
    toggle: "buttons",
    footer: "bar",
  },
  modern: {
    iconSet: "line",
    tickBox: "round",
    textButton: "plain",
    panelHeader: "plain",
    listFrame: "bare",
    optionButton: "flat",
    toggle: "switch",
    footer: "floating",
  },
};

export const LOOK_PREVIEW_BUCKET = "reminders";

// days from today; the past one shows the late chip
export const LOOK_PREVIEW_ITEMS = [
  { title: "pay rent", dueInDays: -1, done: false },
  { title: "water plants", dueInDays: null, done: true },
] as const;
