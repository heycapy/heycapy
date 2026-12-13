import { TextButton } from "@/components/ui/TextButton";
import { MUTED, SETTINGS_NEEDS_CONNECTION } from "./settings-constants";

type SettingsLoadStateProps = {
  failed: boolean;
  onRetry: () => void;
};

export function SettingsLoadState({ failed, onRetry }: SettingsLoadStateProps) {
  if (!failed) return <p className={MUTED}>loading...</p>;
  return (
    <div className="flex flex-col items-start gap-2">
      <p className={MUTED}>{SETTINGS_NEEDS_CONNECTION}</p>
      <TextButton onClick={onRetry}>try again</TextButton>
    </div>
  );
}
