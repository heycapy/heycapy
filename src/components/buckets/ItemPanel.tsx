import { useEffect, type ReactNode } from "react";
import { Modal, ModalTitle } from "@/components/ui/Modal";
import { CloseButton } from "@/components/ui/CloseButton";
import { PANEL_HEADER } from "@/components/ui/constants";
import { useLayoutStore } from "@/store/layout";
import { useUIStore } from "@/store/ui";
import type { ItemId } from "@/types/ids";
import { BucketDot } from "./BucketDot";
import { focusItemRow } from "./useOpenItem";

type ItemPanelProps = {
  // Null once the open item left the list
  itemId: ItemId | null;
  bucket: { id: number; name: string; index: number } | null;
  // Only where the list isn't that bucket's own
  linked?: boolean;
  children: ReactNode;
};

export function ItemPanel({ itemId, bucket, linked = false, children }: ItemPanelProps) {
  const closeSidePanel = useLayoutStore((s) => s.closeSidePanel);
  const setActiveBucketId = useUIStore((s) => s.setActiveBucketId);

  useEffect(() => {
    if (itemId === null) closeSidePanel("item");
  }, [itemId, closeSidePanel]);

  useEffect(() => () => closeSidePanel("item"), [closeSidePanel]);

  const save = () => useLayoutStore.getState().leaveGuard?.() ?? false;

  function saveAndClose() {
    if (itemId !== null && save()) focusItemRow(itemId);
  }

  const name = bucket && (
    <>
      <BucketDot colorIndex={bucket.index} />
      <span className="truncate">{bucket.name}</span>
    </>
  );

  return (
    <Modal open={itemId !== null} onClose={saveAndClose} variant="side">
      <div className={PANEL_HEADER}>
        <ModalTitle className="sr-only">edit item</ModalTitle>
        {linked && bucket ? (
          <button
            type="button"
            onClick={() => save() && setActiveBucketId(bucket.id)}
            className="font-ui text-muted-foreground hover:text-foreground flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm transition-colors"
          >
            {name}
          </button>
        ) : (
          <p className="font-ui text-muted-foreground flex min-w-0 flex-1 items-center gap-2 text-sm">
            {name}
          </p>
        )}
        <CloseButton type="button" onClick={saveAndClose} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5.5 pt-2 pb-6">
        {children}
      </div>
    </Modal>
  );
}
