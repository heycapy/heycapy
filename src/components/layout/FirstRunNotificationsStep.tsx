import { TextButton } from "@/components/ui/TextButton";
import { HINT, LABEL } from "./settings-constants";
import { PushSettings } from "./PushSettings";

type FirstRunNotificationsStepProps = {
  pushOn: boolean;
  onPushChange: (on: boolean) => void;
  onSkip: () => void;
};

export function FirstRunNotificationsStep({
  pushOn,
  onPushChange,
  onSkip,
}: FirstRunNotificationsStepProps) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h2 className={LABEL}>set up notifications</h2>
        <p className={HINT}>reminders only reach you once a channel works. push is the quickest.</p>
      </div>
      <PushSettings compact pending={false} onDevicesChange={onPushChange} />
      <p className={`${HINT} max-sm:hidden`}>
        email, telegram and webhooks are in tweaks → notifications.
      </p>
      {!pushOn && (
        <TextButton variant="ghost" onClick={onSkip} className="self-start">
          skip for now
        </TextButton>
      )}
    </>
  );
}
