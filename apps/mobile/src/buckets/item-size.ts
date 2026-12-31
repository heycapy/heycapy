import { storedChoice } from "@/stored-choice";
import { DEFAULT_ITEM_SIZE, ITEM_SIZE_KEY, ITEM_SIZES } from "./constants";

export const {
  saved: savedItemSize,
  save: saveItemSize,
  useChoice: useItemSize,
} = storedChoice(ITEM_SIZE_KEY, ITEM_SIZES, DEFAULT_ITEM_SIZE);
