import { SwitchRow } from "@/components/layout/SwitchRow";
import { HINT } from "@/components/layout/settings-constants";
import { PANEL_ROWS } from "@/components/ui/constants";
import { toggled } from "@/lib/utils";
import { MEDIUM_OPTIONS, type NotificationMedium } from "../constants";
import { FollowTag } from "../FollowTag";
import type { BucketForm } from "./useBucketForm";

const NOT_SET_UP: Record<NotificationMedium, string> = {
  email: "email isn't set up yet, that's in tweaks",
  ntfy: "ntfy needs a server and topic, that's in tweaks",
  telegram: "telegram isn't connected yet, that's in tweaks",
  push: "push is off on every device, turn it on in tweaks",
};

export function ChannelsPage({ form }: { form: BucketForm }) {
  const { channels, setChannels, defaults, availability, pending } = form;
  const missing = availability ? channels.medium.filter((m) => !availability[m]) : [];

  return (
    <div role="group" aria-label="channels" className="flex flex-col gap-3">
      <div data-label-row className="flex items-center justify-between gap-2">
        <p className={HINT}>where your reminders from this bucket go</p>
        <FollowTag
          following={!!channels.followsTweaks}
          onUseTweaks={() => defaults && setChannels(defaults.channels)}
          disabled={pending || !defaults}
        />
      </div>
      <div className={PANEL_ROWS}>
        {MEDIUM_OPTIONS.map((option) => (
          <SwitchRow
            key={option.value}
            label={option.label}
            on={channels.medium.includes(option.value)}
            onChange={() =>
              setChannels({
                ...channels,
                medium: toggled(channels.medium, option.value),
                followsTweaks: false,
              })
            }
            disabled={pending}
          />
        ))}
        {availability?.webhooks.map((webhook) => (
          <SwitchRow
            key={webhook.id}
            label={webhook.name}
            on={channels.webhooks.includes(webhook.id)}
            onChange={() =>
              setChannels({
                ...channels,
                webhooks: toggled(channels.webhooks, webhook.id),
                followsTweaks: false,
              })
            }
            disabled={pending}
          />
        ))}
      </div>
      {missing.map((medium) => (
        <p key={medium} className="text-warning font-ui text-xs">
          ⚠ {NOT_SET_UP[medium]}
        </p>
      ))}
      {availability?.webhooks.length === 0 && (
        <p className={HINT}>discord, slack or your own server: tweaks → reminders → other apps</p>
      )}
    </div>
  );
}
