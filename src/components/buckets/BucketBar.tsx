import type { CSSProperties, RefObject } from "react";
import { BarButton } from "@/components/ui/BarButton";
import { KeyHint } from "@/components/ui/KeyHint";
import { Icon } from "@/components/ui/Icon";
import { Sprite } from "@/components/capy/Sprite";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { useLayoutStore } from "@/store/layout";
import { cn } from "@/lib/utils";
import type { ViewerBucket } from "@/lib/buckets/access";
import { BucketSwitcher } from "./BucketSwitcher";
import { BucketTargetPicker } from "./BucketTargetPicker";
import type { BucketOrder } from "./useBucketOrder";

function CapyButton() {
  const chatOpen = useLayoutStore((s) => s.chatState !== "closed");
  const setChatState = useLayoutStore((s) => s.setChatState);
  return (
    <BarButton
      aria-label="chat with capy"
      aria-expanded={chatOpen}
      onClick={() => setChatState(chatOpen ? "closed" : "open")}
      className={cn("h-12 min-w-12 gap-0", chatOpen && "bg-muted")}
    >
      <Sprite id="capy-idle-blink" size={32} still />
      <KeyHint action="capy" className="mr-3" />
    </BarButton>
  );
}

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

  if (hidden) return null;

  return (
    <div
      style={{ "--keyboard-inset": `${keyboardInset}px` } as CSSProperties}
      className="bg-background sticky bottom-(--keyboard-inset) z-20 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div
        data-testid="add-box"
        className="max-w-column hand-left:flex-row-reverse mx-auto flex min-h-12 w-full items-center gap-2 px-3 sm:px-7"
      >
        {!addOnly && <BucketSwitcher buckets={buckets} active={active} order={order} />}
        {!addOnly && <CapyButton />}
        {canAdd && target && <BucketTargetPicker {...target} />}
        {canAdd && (
          <BarButton
            ref={buttonRef}
            strong
            aria-label="add item"
            onClick={onAdd}
            className="h-12 min-w-28 flex-1 px-4 font-medium"
          >
            <Icon name="plus" />
            add item
            <KeyHint action="quick-add" />
          </BarButton>
        )}
      </div>
    </div>
  );
}
