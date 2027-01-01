import type { CSSProperties, RefObject } from "react";
import { useBottomBar, useListBackground } from "@/components/looks/LookProvider";
import { BAR_ADD, BAR_BUCKET } from "@/constants";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { useLayoutStore } from "@/store/layout";
import { cn } from "@/lib/utils";
import type { ViewerBucket } from "@/lib/buckets/access";
import { AddButton, CapyButton, SearchButton } from "./BarButtons";
import { BucketSwitcher } from "./BucketSwitcher";
import { BucketTargetPicker } from "./BucketTargetPicker";
import type { BucketOrder } from "./useBucketOrder";

type BucketBarProps = {
  buckets: ViewerBucket[];
  // null while today is open
  active: ViewerBucket | null;
  order: BucketOrder;
  // Where something added from today goes
  target?: { bucket: ViewerBucket; buckets: ViewerBucket[]; onPick: (bucketId: number) => void };
  canAdd: boolean;
  // Focus mode keeps only the add button
  addOnly: boolean;
  hidden: boolean;
  buttonRef: RefObject<HTMLButtonElement | null>;
  onAdd: () => void;
};

export function BucketBar({
  buckets,
  active,
  order,
  target,
  canAdd,
  addOnly,
  hidden,
  buttonRef,
  onAdd,
}: BucketBarProps) {
  const keyboardInset = useKeyboardInset();
  const { barBucket, barAdd, barSearch, barCapy } = useBottomBar();
  const chatOpen = useLayoutStore((s) => s.chatState !== "closed");
  const setChatState = useLayoutStore((s) => s.setChatState);
  const setSearchOpen = useLayoutStore((s) => s.setSearchOpen);
  // With nothing wide, the room goes beside the bucket, so the others stay by the thumb
  const spare = barBucket !== BAR_BUCKET.wide && !(canAdd && barAdd === BAR_ADD.wide);

  const background = useListBackground();

  if (hidden) return null;

  return (
    <div
      style={{ "--keyboard-inset": `${keyboardInset}px` } as CSSProperties}
      data-paper={background}
      className="bg-background paper-page:paper-page-sheet sticky bottom-(--keyboard-inset) z-20 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div
        data-testid="add-box"
        className="max-w-column hand-left:flex-row-reverse mx-auto flex min-h-12 w-full items-center gap-2 px-3 sm:px-7"
      >
        {!addOnly && (
          <>
            <BucketSwitcher buckets={buckets} active={active} order={order} />
            {spare && <span className="flex-1" />}
            {barSearch && <SearchButton onClick={() => setSearchOpen(true)} />}
            <CapyButton
              aria-expanded={chatOpen}
              onClick={() => setChatState(chatOpen ? "closed" : "open")}
              className={cn(chatOpen && "bg-muted")}
            />
          </>
        )}
        {canAdd && target && <BucketTargetPicker {...target} short={barSearch && barCapy} />}
        {canAdd && <AddButton ref={buttonRef} alone={addOnly} onClick={onAdd} />}
      </div>
    </div>
  );
}
