import type { ItemId } from "@/types/ids";
import { useEffect, useRef, useState } from "react";
import { useLayoutStore } from "@/store/layout";
import type { OpenFocus } from "./constants";

export function focusItemRow(id: ItemId) {
  document.querySelector<HTMLElement>(`#item-${id} [data-item-title]`)?.focus();
}

// Which item is open for editing and where the cursor starts, and giving the focus back to its row
// once it closes by keyboard. In the side panel it also closes when something else opens there
export function useOpenItem(inPanel: boolean) {
  const [opened, setOpened] = useState<{
    id: ItemId;
    focus: OpenFocus;
    inPanel: boolean;
  } | null>(null);
  const refocusId = useRef<ItemId | null>(null);
  const panelShown = useLayoutStore((s) => s.sidePanel === "item");
  const openItemPanel = useLayoutStore((s) => s.openItemPanel);
  const closeSidePanel = useLayoutStore((s) => s.closeSidePanel);
  // A window that became wider or narrower saves and closes it, as the editor itself moves
  const current = opened?.inPanel === inPanel && (!inPanel || panelShown) ? opened : null;

  useEffect(() => {
    if (opened !== null || refocusId.current === null) return;
    const id = refocusId.current;
    refocusId.current = null;
    // Focus that moved on to something else while the row folded away stays there
    if (!inPanel && document.activeElement && document.activeElement !== document.body) return;
    focusItemRow(id);
  }, [opened, inPanel]);

  return {
    openId: current?.id ?? null,
    focus: current?.focus ?? "title",
    open(id: ItemId, focus: OpenFocus) {
      if (current?.id === id) return;
      if (inPanel && !openItemPanel()) return;
      setOpened({ id, focus, inPanel });
    },
    close(itemId: ItemId, focusRow: boolean) {
      refocusId.current = focusRow ? itemId : null;
      setOpened(null);
      if (inPanel) closeSidePanel("item");
    },
  };
}
