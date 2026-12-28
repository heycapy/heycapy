import { z } from "zod";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { useSession } from "@/auth/SessionProvider";
import { SERVER } from "@/server/current";
import { request } from "@/server/request";
import { useSavedChanges } from "@/settings/useSavedChanges";
import { useSync } from "@/sync/SyncProvider";
import { removalCall, type Removal } from "./removal";
import { bucketValues } from "./values";

export function useBucketSettings(bucket: SyncedBucket) {
  const { session } = useSession();
  const { refresh } = useSync();
  const path = `buckets/${bucket.id}`;
  const { changed, change } = useSavedChanges<BucketSettingsPatch>(path);

  return {
    values: bucketValues(bucket, changed),
    change,
    // Answers with what was wrong, if anything: a name can be taken, and is then typed again
    async rename(name: string): Promise<string | undefined> {
      const result = await request({
        url: `${SERVER}/api/v1/${path}`,
        method: "PATCH",
        token: session?.token,
        body: { name } satisfies BucketSettingsPatch,
        answer: z.undefined(),
      });
      if (!result.ok) return result.error;
      await refresh();
    },
    async remove(how: Removal): Promise<string | undefined> {
      // What was changed in the bucket without a connection goes first, afterwards it's refused
      await refresh();
      const { path: removal, method } = removalCall(how, bucket.id);
      const result = await request({
        url: `${SERVER}/api/v1/${removal}`,
        method,
        token: session?.token,
        answer: z.undefined(),
      });
      if (!result.ok) return result.error;
      void refresh();
    },
  };
}
