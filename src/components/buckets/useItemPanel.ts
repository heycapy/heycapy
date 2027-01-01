import { ITEM_PANEL_MEDIA_QUERY } from "@/constants";
import { useMediaQuery } from "@/hooks/useMediaQuery";

// Items open beside the list on anything wider than a phone, and in the list on one
export function useItemPanel(): boolean {
  return useMediaQuery(ITEM_PANEL_MEDIA_QUERY);
}
