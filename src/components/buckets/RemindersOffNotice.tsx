import { memberChannels } from "@heycapy/core/rules/parse";
import { useEffect, useState } from "react";
import { TextButton } from "@/components/ui/TextButton";
import { getNotifAvailabilityAction } from "@/app/(app)/actions";
import { MEDIUM_OPTIONS, type NotificationMedium } from "./constants";

type RemindersOffNoticeProps = {
  myChannels: string;
  hasDatedItems: boolean;
  onSetUp: () => void;
};

export function RemindersOffNotice({
  myChannels,
  hasDatedItems,
  onSetUp,
}: RemindersOffNoticeProps) {
  const [working, setWorking] = useState<{
    channels: NotificationMedium[];
    webhookIds: number[];
  } | null>(null);

  useEffect(() => {
    if (!hasDatedItems) return;
    let cancelled = false;
    void getNotifAvailabilityAction().then((available) => {
      if (cancelled) return;
      setWorking({
        channels: MEDIUM_OPTIONS.map((o) => o.value).filter((m) => available[m]),
        webhookIds: available.webhooks.map((w) => w.id),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [myChannels, hasDatedItems]);

  if (!hasDatedItems || working === null) return null;
  if (working.channels.length === 0 && working.webhookIds.length === 0) return null;
  const picked = memberChannels(myChannels);
  if (
    picked.medium.some((m) => working.channels.includes(m)) ||
    picked.webhooks.some((id) => working.webhookIds.includes(id))
  ) {
    return null;
  }

  return (
    <div
      role="status"
      className="rounded-control border-border text-warning font-ui border-rule mx-4 mb-3 flex items-center justify-between gap-3 border px-3 py-2 text-xs"
    >
      <span>⚠ this bucket won&apos;t send you reminders — none of your channels for it work</span>
      <TextButton onClick={onSetUp} className="shrink-0">
        set up
      </TextButton>
    </div>
  );
}
