import type { ReminderSettingsPatch } from "@heycapy/core/reminders/settings";
import { useSync } from "@/sync/SyncProvider";
import { useSavedChanges } from "./useSavedChanges";

export function useReminderSettings() {
  const { snapshot } = useSync();
  const { changed, change } = useSavedChanges<ReminderSettingsPatch>("settings/reminders");
  const synced = snapshot?.reminderSettings;
  return { settings: synced && { ...synced, ...changed }, change };
}
