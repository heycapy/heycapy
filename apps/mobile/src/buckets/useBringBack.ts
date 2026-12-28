import { useCallback } from "react";
import { z } from "zod";
import { useServerCall } from "@/server/useServerCall";
import { useSync } from "@/sync/SyncProvider";

// Answers with what was wrong, if anything
export function useBringBack() {
  const call = useServerCall();
  const { refresh } = useSync();
  return useCallback(
    async (bucketId: number): Promise<string | undefined> => {
      const result = await call({
        path: `buckets/${bucketId}/restore`,
        method: "POST",
        answer: z.undefined(),
      });
      if (!result.ok) return result.error;
      await refresh();
    },
    [call, refresh]
  );
}
