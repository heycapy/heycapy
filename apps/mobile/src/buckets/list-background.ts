import { storedChoice } from "@/stored-choice";
import { DEFAULT_LIST_BACKGROUND, LIST_BACKGROUND_KEY, LIST_BACKGROUNDS } from "./constants";

export const {
  saved: savedListBackground,
  save: saveListBackground,
  useChoice: useListBackground,
} = storedChoice(LIST_BACKGROUND_KEY, LIST_BACKGROUNDS, DEFAULT_LIST_BACKGROUND);
