import { z } from "zod";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { useServerCall } from "@/server/useServerCall";
import { useSavedChanges } from "@/settings/useSavedChanges";
import { useSync } from "@/sync/SyncProvider";
import { removalCall, type Removal } from "./removal";
import { bucketValues } from "./values";

export function useBucketSettings(bucket: SyncedBucket) {
  const call = useServerCall();
  const { refresh } = useSync();
  const path = `buckets/${bucket.id}`;
  const { changed, change } = useSavedChanges<BucketSettingsPatch>(path);

  return {
    values: bucketValues(bucket, changed),
    change,
    // Answers with what was wrong, if anything: a name can be taken, and is then typed again
    async rename(name: string): Promise<string | undefined> {
      const result = await call({
        path,
        method: "PATCH",
        body: { name } satisfies BucketSettingsPatch,
        answer: z.undefined(),
      });
      if (!result.ok) return result.error;
      await refresh();
    },
    async remove(how: Removal): Promise<string | undefined> {
      // What was changed in the bucket without a connection goes first, afterwards it's refused
      await refresh();
      const result = await call({
        ...removalCall(how, bucket.id),
        answer: z.undefined(),
      });
      if (!result.ok) return result.error;
      void refresh();
    },
  };
}
