import { useLocalSearchParams, useRouter } from "expo-router";
import { listBuckets, type SyncedBucket } from "@heycapy/core/buckets/list";
import { BucketDrawer } from "@/bucket-settings/BucketDrawer";
import { useBucketSettings } from "@/bucket-settings/useBucketSettings";
import { TODAY } from "@/buckets/constants";
import { useItemActions } from "@/buckets/ItemActionsProvider";
import { canChange, isOpen, itemsOf } from "@/buckets/items";
import { BUCKET_GONE } from "@/item-form/constants";
import { GoneNotice } from "@/item-form/GoneNotice";
import { peopleIn, type Person } from "@/item-form/people";
import { useSync } from "@/sync/SyncProvider";

export default function Bucket() {
  const router = useRouter();
  const { bucket: id } = useLocalSearchParams<{ bucket: string }>();
  const { snapshot, userId } = useSync();
  if (!snapshot) return null;

  const bucket = listBuckets(snapshot.records, userId).find((b) => String(b.id) === id);
  const close = () => router.back();
  if (!bucket) return <GoneNotice text={BUCKET_GONE} onClose={close} />;
  return (
    <OpenBucket
      bucket={bucket}
      people={peopleIn(snapshot.records, bucket.id, userId)}
      onClose={close}
      onRemoved={() => router.dismissTo({ pathname: "/", params: { bucket: TODAY } })}
    />
  );
}

type OpenBucketProps = {
  bucket: SyncedBucket;
  people: Person[];
  onClose: () => void;
  onRemoved: () => void;
};

function OpenBucket({ bucket, people, onClose, onRemoved }: OpenBucketProps) {
  const owner = people.find((person) => person.userId === bucket.userId && !person.isYou);
  const { values, change, rename, remove } = useBucketSettings(bucket);
  const { bucketGone, snapshot } = useItemActions();
  const { userId } = useSync();
  const router = useRouter();
  const open = snapshot ? itemsOf(snapshot, bucket, userId).filter(isOpen).length : 0;
  const arrangeable = values.settings.sortBy === "manual" && canChange(bucket) && open > 1;
  return (
    <BucketDrawer
      bucket={bucket}
      owner={owner}
      people={people}
      values={values}
      onChange={change}
      onRename={rename}
      onRemove={async (how) => {
        const problem = await remove(how);
        if (problem) return problem;
        if (how !== "leave") {
          void bucketGone(bucket, how === "archive" ? "archived" : "deleted");
        }
        onRemoved();
      }}
      onArrange={
        arrangeable
          ? () => router.push({ pathname: "/arrange", params: { bucket: bucket.id } })
          : undefined
      }
      onClose={onClose}
    />
  );
}
