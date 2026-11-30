import { useTransition } from "react";
import { checkAIKeyAction, saveAvatarAction, updateUserSettingsAction } from "@/app/(app)/actions";
import { UNSAVED_OFFLINE } from "@/hooks/constants";
import { useUIStore } from "@/store/ui";
import type { AvatarDraft } from "@/components/avatar/AvatarEditor";

type SettingsSave = {
  formValues: () => Parameters<typeof updateUserSettingsAction>[0];
  avatarDraft: AvatarDraft;
  setError: (error: string) => void;
  onSaved: () => void;
  onFailed: () => void;
};

// A call that throws never reached the server, so say so instead of leaving the sheet waiting
export function useSettingsSave({
  formValues,
  avatarDraft,
  setError,
  onSaved,
  onFailed,
}: SettingsSave) {
  const [pending, startTransition] = useTransition();
  const tickRefresh = useUIStore((s) => s.tickRefresh);

  function save() {
    if (pending) return;
    setError("");
    startTransition(async () => {
      const result = await updateUserSettingsAction(formValues()).catch(() => null);
      if (!result?.ok) {
        setError(result ? result.error : UNSAVED_OFFLINE);
        onFailed();
        return;
      }
      if (result.aiChanged) void checkAIKeyAction().then(tickRefresh);
      if (avatarDraft) {
        const avatarResult = await saveAvatarAction(avatarDraft.avatar).catch(() => null);
        if (!avatarResult?.ok) {
          setError(avatarResult ? avatarResult.error : UNSAVED_OFFLINE);
          onFailed();
          return;
        }
      }
      onSaved();
    });
  }

  return { pending, save };
}
