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
    <div className="hand-left:flex-row-reverse flex items-center justify-between gap-3 px-5 pt-4 pb-2">
      {buckets.length > 1 ? (
        <BucketTargetPicker variant="switch" bucket={bucket} buckets={buckets} onPick={onPick} />
      ) : (
        <h2 className="font-display truncate text-2xl font-bold">
          {bucket.icon ? `${bucket.icon} ${bucket.name}` : bucket.name}
        </h2>
      )}
      <span className="text-muted-foreground font-ui shrink-0 text-base">{todo} to do</span>
    </div>
  );
}
