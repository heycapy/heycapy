import { SIDE_DOCK_MEDIA_QUERY } from "@/constants";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useUIStore } from "@/store/ui";

// Items open beside the list where there is room for both, and in the list everywhere else
export function useItemPanel(): boolean {
  const docked = useMediaQuery(SIDE_DOCK_MEDIA_QUERY);
  const focusMode = useUIStore((s) => s.focusMode);
  return docked && !focusMode;
}
