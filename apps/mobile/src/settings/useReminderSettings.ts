import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { z } from "zod";
import type { ReminderSettingsPatch } from "@heycapy/core/reminders/settings";
import { useSession } from "@/auth/SessionProvider";
import { SERVER } from "@/server/current";
import { request } from "@/server/request";
import { useSync } from "@/sync/SyncProvider";
import { NOT_SAVED, SAVE_WAIT_MS } from "./constants";
import { createSaver } from "./saver";

// The account's reminder settings as they came with the last sync, with what is changed here on top
export function useReminderSettings() {
  const { session } = useSession();
  const { snapshot, refresh } = useSync();
  const [changed, setChanged] = useState<ReminderSettingsPatch>({});
  // Both stay the same for as long as someone is signed in
  const [saver] = useState(() =>
    createSaver({
      waitMs: SAVE_WAIT_MS,
      send: (patch) =>
        request({
          url: `${SERVER}/api/v1/settings/reminders`,
          method: "PATCH",
          token: session?.token,
          body: patch,
          answer: z.undefined(),
        }),
      // The phone plans its reminders by what the sync brings
      onSaved: () => void refresh(),
      onFailed: (error) => {
        setChanged({});
        Alert.alert(NOT_SAVED, error);
      },
    })
  );
  useEffect(() => () => void saver.flush(), [saver]);

  const synced = snapshot?.reminderSettings;
  return {
    settings: synced && { ...synced, ...changed },
    change(patch: ReminderSettingsPatch) {
      setChanged((before) => ({ ...before, ...patch }));
      saver.change(patch);
    },
  };
}
