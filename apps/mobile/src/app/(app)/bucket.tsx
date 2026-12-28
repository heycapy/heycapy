import { useLocalSearchParams, useRouter } from "expo-router";
import { listBuckets, type SyncedBucket } from "@heycapy/core/buckets/list";
import { BucketDrawer } from "@/bucket-settings/BucketDrawer";
import { useBucketSettings } from "@/bucket-settings/useBucketSettings";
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
  const owner = peopleIn(snapshot.records, bucket.id, userId).find(
    (person) => person.userId === bucket.userId && !person.isYou
  );
  return <OpenBucket bucket={bucket} owner={owner} onClose={close} />;
}

type OpenBucketProps = { bucket: SyncedBucket; owner: Person | undefined; onClose: () => void };

function OpenBucket({ bucket, owner, onClose }: OpenBucketProps) {
  const { values, change, rename } = useBucketSettings(bucket);
  return (
    <BucketDrawer
      bucket={bucket}
      owner={owner}
      values={values}
      onChange={change}
      onRename={rename}
      onClose={onClose}
    />
  );
}
