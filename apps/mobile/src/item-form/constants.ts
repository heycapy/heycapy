export const SAVE_FAILED = "couldn't keep the item on this phone · check that it has free space";
export const BUCKET_GONE = "this bucket is gone, or you can't change it any more";
// A member who has not picked a name
export const NAMELESS = "someone";
export const TITLE_MISSING = "give it a title first";

// How much of the screen the open detail may take
export const PANEL_HEIGHT = 0.5;

export const REPEAT_INTERVAL_DIGITS = 3;
export const REMINDER_AMOUNT_DIGITS = 4;
export const FIRST_REMINDER_UNIT_MINS = 60;

export const MORNING = { hour: "9", min: "00", ampm: "am" } as const;

export const ITEM_GONE = "this item was deleted or moved, so it can't be saved";
export const LEAVE_EDIT = {
  title: "this can't be saved yet",
  message: "leaving now loses your changes to this item",
  leave: "discard changes",
  stay: "keep editing",
};
