import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { listBuckets, type SyncedBucket } from "@heycapy/core/buckets/list";
import { useItemActions } from "@/buckets/ItemActionsProvider";
import { BUCKET_GONE } from "@/item-form/constants";
import { GoneNotice } from "@/item-form/GoneNotice";
import { peopleIn, type Person } from "@/item-form/people";
import { useSync } from "@/sync/SyncProvider";
import { BucketSettings } from "./BucketSettings";
import { useBucketSettings } from "./useBucketSettings";

type BucketOfProps = {
  id: number;
  // It may be gone by then, which is no news to who removed it
  closing: boolean;
  onClose: () => void;
  onRemoved: () => void;
};

export function BucketOf({ id, closing, onClose, onRemoved }: BucketOfProps) {
  const { top } = useSafeAreaInsets();
  const { snapshot, userId } = useSync();
  if (!snapshot) return null;

  const bucket = listBuckets(snapshot.records, userId).find((b) => b.id === id);
  if (!bucket) {
    return closing ? null : (
      <View style={{ paddingTop: top }}>
        <GoneNotice text={BUCKET_GONE} onClose={onClose} />
      </View>
    );
  }
  return (
    <OpenBucket
      bucket={bucket}
      people={peopleIn(snapshot.records, bucket.id, userId)}
      onClose={onClose}
      onRemoved={onRemoved}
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
  const { bucketGone } = useItemActions();
  return (
    <BucketSettings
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
      onClose={onClose}
    />
  );
}
