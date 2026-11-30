import { BucketTargetPicker } from "./BucketTargetPicker";
import type { ViewerBucket } from "@/lib/buckets/access";

type SimpleHeadingProps = {
  bucket: ViewerBucket;
  buckets: ViewerBucket[];
  todo: number;
  onPick: (bucketId: number) => void;
};

export function SimpleHeading({ bucket, buckets, todo, onPick }: SimpleHeadingProps) {
  return (
    <div className="hand-left:flex-row-reverse flex items-center justify-between gap-3 px-4 pt-5 pb-3">
      <div className="hand-left:items-end flex min-w-0 flex-col gap-0.5">
        <h2 className="font-display hand-left:text-right max-w-full truncate text-3xl leading-tight font-bold">
          {bucket.icon ? `${bucket.icon} ${bucket.name}` : bucket.name}
        </h2>
        <span className="text-muted-foreground font-ui text-base">{todo} to do</span>
      </div>
      {buckets.length > 1 && (
        <BucketTargetPicker variant="switch" bucket={bucket} buckets={buckets} onPick={onPick} />
      )}
    </div>
  );
}
