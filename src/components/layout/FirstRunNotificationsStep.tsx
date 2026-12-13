import { HINT, LABEL } from "./settings-constants";
import { PushSettings } from "./PushSettings";

type FirstRunNotificationsStepProps = {
  onPushChange: (on: boolean) => void;
};

export function FirstRunNotificationsStep({ onPushChange }: FirstRunNotificationsStepProps) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h2 className={LABEL}>set up notifications</h2>
        <p className={HINT}>
          reminders only reach you once a channel works. push is the quickest, turn it on here and
          you&apos;re done.
        </p>
      </div>
      <PushSettings pending={false} onDevicesChange={onPushChange} />
    </>
  );
}
