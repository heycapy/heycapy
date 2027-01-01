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
  // A new item is being written in it
  composing?: boolean;
  bucket: { id: number; name: string; index: number } | null;
  // Only where the list isn't that bucket's own
  linked?: boolean;
  children: ReactNode;
};

export function ItemPanel({
  itemId,
  composing = false,
  bucket,
  linked = false,
  children,
}: ItemPanelProps) {
  const closeSidePanel = useLayoutStore((s) => s.closeSidePanel);
  const setActiveBucketId = useUIStore((s) => s.setActiveBucketId);

  const open = composing || itemId !== null;
  const title = composing ? "new item" : "edit item";

  useEffect(() => {
    if (!open) closeSidePanel("item");
  }, [open, closeSidePanel]);

  useEffect(() => () => closeSidePanel("item"), [closeSidePanel]);

  const save = () => useLayoutStore.getState().leaveGuard?.() ?? false;

  function saveAndClose() {
    if (open && save() && itemId !== null) focusItemRow(itemId);
  }

  return (
    <Modal open={open} onClose={saveAndClose} variant="side">
      <div className={PANEL_HEADER}>
        {linked && bucket ? (
          <>
            <ModalTitle className="sr-only">{title}</ModalTitle>
            <button
              type="button"
              onClick={() => save() && setActiveBucketId(bucket.id)}
              className="font-ui text-muted-foreground hover:text-foreground flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm transition-colors"
            >
              <BucketDot colorIndex={bucket.index} />
              <span className="truncate">{bucket.name}</span>
            </button>
          </>
        ) : (
          <ModalTitle className="font-ui flex-1 text-xl font-semibold">{title}</ModalTitle>
        )}
        <CloseButton type="button" onClick={saveAndClose} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5.5 pt-2">
        {children}
      </div>
    </Modal>
  );
}
