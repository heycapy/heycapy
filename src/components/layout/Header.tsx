import { useId } from "react";
import { useListBackground } from "@/components/looks/LookProvider";
import { BarButton } from "@/components/ui/BarButton";
import { Icon } from "@/components/ui/Icon";
import { KeyHint } from "@/components/ui/KeyHint";
import { NewDot } from "@/components/ui/NewDot";
import { currentPlace } from "@/lib/keybinds/navigate";
import { useLayoutStore } from "@/store/layout";
import { useUIStore } from "@/store/ui";
import { SyncChip } from "./SyncChip";

type HeaderProps = {
  tweaksOpen: boolean;
  onTweaks: () => void;
  unseenRelease: boolean;
};

function TweaksButton({ tweaksOpen, onTweaks, unseenRelease }: HeaderProps) {
  const newsId = useId();
  return (
    <div className="relative">
      <BarButton
        onClick={onTweaks}
        aria-label="tweaks"
        aria-describedby={unseenRelease ? newsId : undefined}
        aria-haspopup="dialog"
        aria-expanded={tweaksOpen}
        className="bg-background h-11 min-w-11 gap-0"
      >
        <Icon name="menu" />
        <KeyHint action="tweaks" className="mr-3" />
      </BarButton>
      {unseenRelease && (
        <>
          <NewDot className="pointer-events-none absolute top-0.5 right-0.5 size-2.5" />
          <span id={newsId} hidden>
            something new
          </span>
        </>
      )}
    </div>
  );
}

// Nothing to show on today, which isn't a bucket
function BucketDots() {
  const order = useLayoutStore((s) => s.bucketOrder);
  const activeBucketId = useUIStore((s) => s.activeBucketId);
  const todayOpen = useUIStore((s) => s.todayOpen);
  const requestBucketSettings = useUIStore((s) => s.requestBucketSettings);
  const place = currentPlace(order, activeBucketId, todayOpen);
  if (place === "today") return null;
  return (
    <BarButton
      aria-label="bucket settings"
      onClick={() => requestBucketSettings(place)}
      className="bg-background h-11 min-w-11 gap-0"
    >
      <Icon name="more" />
      <KeyHint action="bucket-settings" className="mr-3" />
    </BarButton>
  );
}

export function Header(props: HeaderProps) {
  const background = useListBackground();
  return (
    <div data-paper={background} className="paper-page:paper-header-sheet">
      <header className="max-w-column mx-auto flex w-full items-center gap-2 px-3 pt-3 pb-2 sm:px-7">
        <TweaksButton {...props} />
        <div className="ml-auto flex items-center gap-2">
          <SyncChip />
          <BucketDots />
        </div>
      </header>
    </div>
  );
}
