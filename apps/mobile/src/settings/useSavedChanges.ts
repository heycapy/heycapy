import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { z } from "zod";
import { useSession } from "@/auth/SessionProvider";
import { SERVER } from "@/server/current";
import { request } from "@/server/request";
import { useSync } from "@/sync/SyncProvider";
import { NOT_SAVED, SAVE_WAIT_MS } from "./constants";
import { createSaver } from "./saver";

// Changes are shown at once, on top of what the last sync brought, and sent by themselves
export function useSavedChanges<Patch extends object>(path: string, onRefused?: () => void) {
  const { session } = useSession();
  const { refresh } = useSync();
  const [changed, setChanged] = useState<Partial<Patch>>({});
  // All three stay the same for as long as someone is signed in and looks at one thing
  const [saver] = useState(() =>
    createSaver<Patch>({
      waitMs: SAVE_WAIT_MS,
      send: (patch) =>
        request({
          url: `${SERVER}/api/v1/${path}`,
          method: "PATCH",
          token: session?.token,
          body: patch,
          answer: z.undefined(),
        }),
      onSaved: () => void refresh(),
      onFailed: (error) => {
        setChanged({});
        onRefused?.();
        Alert.alert(NOT_SAVED, error);
      },
    })
  );
  useEffect(() => () => void saver.flush(), [saver]);

  return {
    changed,
    change(patch: Patch) {
      setChanged((before) => ({ ...before, ...patch }));
      saver.change(patch);
    },
  };
}
