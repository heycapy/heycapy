import { bucketColor, TODAY_COLOR } from "./bucket-color";

// Without a colour it's today, which isn't a bucket
export function BucketDot({ colorIndex }: { colorIndex?: number }) {
  return (
    <span
      aria-hidden
      className="size-2.5 shrink-0 rounded-(--dot-radius)"
      style={{
        backgroundColor: colorIndex === undefined ? TODAY_COLOR : bucketColor(colorIndex),
      }}
    />
  );
}
