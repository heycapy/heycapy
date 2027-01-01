import { AddButton, BucketButton, CapyButton, SearchButton } from "@/components/buckets/BarButtons";
import { bucketColor } from "@/components/buckets/bucket-color";
import { useBottomBar } from "@/components/looks/LookProvider";
import { LOOK_PREVIEW_BUCKET } from "@/components/looks/constants";
import { BAR_ADD, BAR_BUCKET } from "@/constants";
import { HINT } from "./settings-constants";

const PILE = [0, 1, 2].map(bucketColor);

// The end of the list drawn small, so its buttons don't look like ones to press
export function BottomBarPreview() {
  const { barBucket, barAdd, barSearch } = useBottomBar();
  return (
    <div className="flex flex-col gap-1.5">
      <span className={HINT}>preview</span>
      <div
        inert
        aria-hidden
        data-testid="bar-preview"
        className="border-frame border-border bg-background rounded-panel flex flex-col gap-2.5 overflow-hidden p-3"
      >
        {["w-1/2", "w-1/3"].map((width) => (
          <div key={width} className="hand-left:flex-row-reverse flex items-center gap-2.5">
            <span className="border-muted-foreground/40 size-3.5 rounded-(--dot-radius) border-2" />
            <span className={`bg-muted h-1.5 ${width}`} />
          </div>
        ))}
        <div className="hand-left:flex-row-reverse mt-1 flex [zoom:0.8] gap-2">
          <BucketButton name={LOOK_PREVIEW_BUCKET} colorIndex={0} pile={PILE} />
          {barBucket !== BAR_BUCKET.wide && barAdd !== BAR_ADD.wide && <span className="flex-1" />}
          {barSearch && <SearchButton />}
          <CapyButton />
          <AddButton />
        </div>
      </div>
    </div>
  );
}
