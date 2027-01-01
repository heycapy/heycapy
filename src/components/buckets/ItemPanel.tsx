import { useEffect, type ReactNode } from "react";
import { SidePanel } from "@/components/ui/SidePanel";
import { useLayoutStore } from "@/store/layout";
import type { ItemId } from "@/types/ids";
import { focusItemRow } from "./useOpenItem";

type ItemPanelProps = {
  // Null once the open item left the list
  itemId: ItemId | null;
  bucketName: string;
  children: ReactNode;
};

export function ItemPanel({ itemId, bucketName, children }: ItemPanelProps) {
  const closeSidePanel = useLayoutStore((s) => s.closeSidePanel);

  useEffect(() => {
    if (itemId === null) closeSidePanel("item");
  }, [itemId, closeSidePanel]);

  useEffect(() => () => closeSidePanel("item"), [closeSidePanel]);

  function saveAndClose() {
    if (itemId !== null && useLayoutStore.getState().leaveGuard?.()) focusItemRow(itemId);
  }

  return (
    <SidePanel
      open={itemId !== null}
      onClose={saveAndClose}
      title="edit item"
      context={bucketName}
      narrow="sheet"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-1">{children}</div>
    </SidePanel>
  );
}
