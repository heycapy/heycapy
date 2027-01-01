import type { BucketKind } from "@heycapy/core/buckets/new";
import type { SyncStatus } from "@/sync/runner";

// What the address holds in place of a bucket's id
export const TODAY = "today";
export const TODAY_LIST = "today";

export const GETTING_BUCKETS = "getting your buckets";
export const NO_BUCKETS = "no buckets yet";
export const CHANGE_FAILED = "couldn't keep that on this phone · check that it has free space";
export const NEW_BUCKET = "new bucket";
export const KIND_HINTS: Record<BucketKind, string> = {
  reminders: "sorted by when it's due",
  subscriptions: "amount, plan and website · reminds 3 days before",
  work: "priority, project and notes · reminds a day before, quiet after 6 pm",
  birthdays: "date of birth · every year, reminds a week before and on the day",
};
export const OWN_ORDER = "sort by your own order?";
export const USE_OWN_ORDER = "Use my own order";
export const KEEP_SORT = "Cancel";
export const ARRANGE_BUCKETS = "arrange buckets";
export const NOT_ARRANGED = "that order wasn't saved";
export const JOIN_BUCKET = "join a bucket";
export const JOIN_HINT = "type the code someone sent you, or paste their link";
export const OLD_BUCKETS = "old buckets";
export const NO_OLD_BUCKETS = "no old buckets";
export const NOT_BROUGHT_BACK = "that bucket wasn't brought back";
export const FOR_NO_ONE = "for no one";
export const FACES_MAX = 3;
export const NO_ITEMS = "no items yet";
export const NOTHING_TODAY = "nothing late or due today";
export const ALL_DONE = "nothing open here";
export const SEARCH_HINT = "type to search every bucket";
export const NO_MATCH = "no items match";
export const SEARCH_MAX_LENGTH = 200;

export const FIRST_SYNC_NOTICES: Partial<Record<SyncStatus, string>> = {
  retry: "can't reach heycapy · check your connection",
  upgrade: "update the app to see your buckets",
  failed: "this phone can't save your buckets · check that it has free space",
};

// Minutes since midnight
export const EVENING = 18 * 60;
// Like Date.getDay()
export const MONDAY = 1;

export const UNDO_MS = 5_000;

export const TODAY_SORTED = "today is sorted by time";
export const TODAY_SORTED_MS = 3_500;

// The bottom bar from left to right, until someone arranges it
export const BAR_BUTTONS = ["lists", "search", "capy", "add"] as const;
export type BarButton = (typeof BAR_BUTTONS)[number];
export const HIDEABLE_BUTTONS: readonly BarButton[] = ["search", "capy"];
export const HIDDEN_AT_FIRST: readonly BarButton[] = ["search", "capy"];
export const BAR_BUTTON_NAMES: Record<BarButton, string> = {
  lists: "bucket",
  search: "search",
  capy: "capy",
  add: "add",
};
export const ADD_ITEM = "add item";
export const BOTTOM_BAR_KEY = "bottomBar";
export const BUCKET_SIZES = ["icon", "name", "wide"] as const;
export type BucketSize = (typeof BUCKET_SIZES)[number];
export const ADD_SIZES = ["small", "wide"] as const;
export type AddSize = (typeof ADD_SIZES)[number];
export type BarSizes = { lists: BucketSize; add: AddSize };
export const SIZES_AT_FIRST: BarSizes = { lists: "name", add: "wide" };

export const ITEM_SIZE_KEY = "itemSize";
export const ITEM_SIZES = ["roomy", "compact"] as const;
export type ItemSize = (typeof ITEM_SIZES)[number];
export const DEFAULT_ITEM_SIZE: ItemSize = "roomy";

export const LIST_BACKGROUND_KEY = "listBackground";
export const LIST_BACKGROUNDS = ["none", "dots", "grid"] as const;
export type ListBackground = (typeof LIST_BACKGROUNDS)[number];
export type Pattern = Exclude<ListBackground, "none">;
export const DEFAULT_LIST_BACKGROUND: ListBackground = "none";

export const TICK_SOUND_KEY = "tickSound";
export const TICK_SOUND_OFF = "off";
export const TICK_SOUNDS = [TICK_SOUND_OFF, "chime", "sparkle", "success", "harp"] as const;
export type TickSound = (typeof TICK_SOUNDS)[number];
export const DEFAULT_TICK_SOUND: TickSound = "chime";
