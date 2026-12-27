import {
  BOX,
  SECTION,
  HINT,
  LABEL,
  SETTINGS_PARTLY_LOADED,
} from "@/components/layout/settings-constants";
import { UNSAVED_OFFLINE } from "@/hooks/constants";
import { useEffect, useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cn, toggled } from "@/lib/utils";
import { charCountColor } from "@/components/ui/input";
import { TextButton } from "@/components/ui/TextButton";
import { BucketRulesFields } from "./BucketRulesFields";
import { ViewOnlyNotice } from "./ViewOnlyNotice";
import { MyChannelsPicker, type NotifAvailability } from "./MyChannelsPicker";
import {
  parseBucketSettings,
  savedSettingsKey,
  type BucketSettingsValues,
} from "./parseBucketSettings";
import { parseDurationToDays } from "@heycapy/core/time/duration";
import {
  updateBucketSettingsAction,
  updateMyChannelsAction,
  archiveBucketAction,
  deleteBucketAction,
  getNotifAvailabilityAction,
  getBucketDefaultsAction,
} from "@/app/(app)/actions";
import { BUCKET_NAME_MAX_LENGTH } from "@/constants";
import type { ViewerBucket } from "@/lib/buckets/access";
import { memberChannels } from "@heycapy/core/rules/parse";
import type { MemberChannels } from "@heycapy/core/rules/schemas";
import { FollowTag } from "./FollowTag";
import { BucketMembersPanel } from "./BucketMembersPanel";
import { Tab } from "@/components/ui/Tab";

export type SettingsTab = "items" | "notifications" | "advanced" | "members";

const OWNER_TABS: SettingsTab[] = ["items", "notifications", "advanced", "members"];
// A member sees the bucket's rules but changes only where their own reminders go
const MEMBER_TABS: SettingsTab[] = ["items", "notifications", "members"];

type BucketSettingsFormProps = {
  bucket: ViewerBucket;
  clocksDiffer: boolean;
  onClose: () => void;
  onOpenSchema: () => void;
  onOpenTelegram: () => void;
  onOpenWebhook: () => void;
  initialTab?: SettingsTab;
};

// Mounted fresh on every open, so the form always starts from the saved settings
export function BucketSettingsForm({
  bucket,
  clocksDiffer,
  onClose,
  onOpenSchema,
  onOpenTelegram,
  onOpenWebhook,
  initialTab = "items",
}: BucketSettingsFormProps) {
  const router = useRouter();
  const nameId = useId();
  const tabs = bucket.isOwner ? OWNER_TABS : MEMBER_TABS;
  const [tab, setTab] = useState<SettingsTab>(tabs.includes(initialTab) ? initialTab : tabs[0]);
  const [values, setValues] = useState<BucketSettingsValues>(() => parseBucketSettings(bucket));
  const [channels, setChannels] = useState<MemberChannels>(() => memberChannels(bucket.myChannels));
  // A save closes the form before the saved bucket arrives, so opening it again at once can start
  // from the old settings; take the saved ones up when they land
  const saved = savedSettingsKey(bucket);
  const [shownSaved, setShownSaved] = useState(saved);
  if (saved !== shownSaved) {
    setShownSaved(saved);
    setValues(parseBucketSettings(bucket));
    setChannels(memberChannels(bucket.myChannels));
  }
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notifAvailability, setNotifAvailability] = useState<NotifAvailability>();
  const [defaults, setDefaults] = useState<Awaited<ReturnType<typeof getBucketDefaultsAction>>>();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    const failed = () => {
      if (!cancelled) setError(SETTINGS_PARTLY_LOADED);
    };
    getNotifAvailabilityAction().then((result) => {
      if (!cancelled) setNotifAvailability(result);
    }, failed);
    getBucketDefaultsAction().then((result) => {
      if (!cancelled) setDefaults(result);
    }, failed);
    return () => {
      cancelled = true;
    };
  }, []);

  function set<K extends keyof BucketSettingsValues>(key: K, value: BucketSettingsValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  // A call that throws never reached the server, so say so instead of leaving the form waiting
  function run(task: () => Promise<void>) {
    if (pending) return;
    setError("");
    startTransition(async () => {
      try {
        await task();
      } catch {
        setError(UNSAVED_OFFLINE);
      }
    });
  }

  function handleSave() {
    run(async () => {
      const result = !bucket.isOwner
        ? await updateMyChannelsAction(bucket.id, channels)
        : await updateBucketSettingsAction(
            bucket.id,
            values.name,
            {
              sortBy: values.sortBy,
              drag: values.drag,
              readonly: values.readonly,
              showCompleted: values.showCompleted,
              recurrenceMode: values.recurrenceMode,
              defaultDeadlineOffsetDays: parseDurationToDays(values.defaultDeadlineOffset),
            },
            {
              reminderButtons: values.reminderButtons,
              notifyAt: values.notifyAt || undefined,
              defaultReminders: values.defaultReminders,
              repeat: values.repeat,
            },
            {
              notifyOnArrival: values.notifyOnArrival,
              notifyWhenOverdue: values.notifyWhenOverdue,
              overdueRepeatHours: values.overdueRepeatHours,
              overdueFirstAlertMins: values.overdueFirstAlertMins,
            },
            channels,
            values.followsTweaks
          );
      if (result.ok) onClose();
      else setError(result.error);
    });
  }

  function handleArchive() {
    run(async () => {
      await archiveBucketAction(bucket.id);
      router.refresh();
      onClose();
    });
  }

  function handleDelete() {
    run(async () => {
      await deleteBucketAction(bucket.id);
      router.refresh();
      onClose();
    });
  }

  const showSave = tab === "notifications" || (bucket.isOwner && tab === "items");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-col gap-4 px-4 pt-4 pb-0">
        {bucket.isOwner && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={nameId} className={LABEL}>
              name
            </label>
            <input
              id={nameId}
              type="text"
              value={values.name}
              onChange={(e) => set("name", e.target.value)}
              maxLength={BUCKET_NAME_MAX_LENGTH}
              disabled={pending}
              className="border-border focus:border-foreground font-ui w-full border-b bg-transparent py-1.5 text-xs outline-none disabled:opacity-50"
            />
            {values.name.length > 0 && (
              <p
                className={cn(
                  "font-ui text-2xs text-right transition-colors",
                  charCountColor(values.name.length, BUCKET_NAME_MAX_LENGTH)
                )}
              >
                {values.name.length}/{BUCKET_NAME_MAX_LENGTH}
              </p>
            )}
            {error && <span className="text-destructive font-ui text-xs">{error}</span>}
          </div>
        )}
        <div className="border-border scrollbar-hide -mx-1.5 flex gap-0.5 overflow-x-auto border-b px-0 pb-1">
          {tabs.map((t) => (
            <Tab key={t} active={tab === t} onClick={() => setTab(t)} className="px-1.5 py-1.5">
              {t}
            </Tab>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
        {!bucket.isOwner && (tab === "items" || tab === "notifications") && (
          <ViewOnlyNotice tab={tab} />
        )}

        {tab === "notifications" && (
          <div className={BOX}>
            <span className={SECTION}>where</span>
            <MyChannelsPicker
              mediums={channels.medium}
              webhooks={channels.webhooks}
              onMediumToggle={(m) =>
                setChannels((prev) => ({
                  ...prev,
                  medium: toggled(prev.medium, m),
                  followsTweaks: false,
                }))
              }
              onWebhookToggle={(id) =>
                setChannels((prev) => ({
                  ...prev,
                  webhooks: toggled(prev.webhooks, id),
                  followsTweaks: false,
                }))
              }
              notifAvailability={notifAvailability}
              labelTag={
                <FollowTag
                  following={!!channels.followsTweaks}
                  onUseTweaks={() => defaults && setChannels(defaults.channels)}
                  disabled={pending || !defaults}
                />
              }
            />
          </div>
        )}

        {(tab === "items" || tab === "notifications") && (
          <BucketRulesFields
            activeTab={tab}
            values={values}
            setValues={setValues}
            clocksDiffer={clocksDiffer}
            disabled={pending}
            locked={!bucket.isOwner}
            defaults={defaults?.rules}
          />
        )}

        {bucket.isOwner && tab === "notifications" && (
          <div className={BOX}>
            <span className={SECTION}>telegram bot</span>
            <p className={HINT}>
              set an alias shortcut, deadline buttons, time slots, and recurring options
            </p>
            <TextButton onClick={onOpenTelegram} className="w-fit">
              configure telegram
            </TextButton>
          </div>
        )}

        {tab === "members" && <BucketMembersPanel bucket={bucket} onLeft={onClose} />}

        {tab === "advanced" && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <p className={LABEL}>schema</p>
              <p className={HINT}>define custom fields and notification rules for this bucket</p>
              <TextButton onClick={onOpenSchema} className="w-fit">
                configure schema
              </TextButton>
            </div>

            <div className="border-border border-t" />

            <div className="flex flex-col gap-1.5">
              <p className={LABEL}>webhook</p>
              <p className={HINT}>receive items from external services via HTTP</p>
              <TextButton onClick={onOpenWebhook} className="w-fit">
                configure webhook
              </TextButton>
            </div>

            <div className="border-border border-t" />

            <div className="flex flex-col gap-3">
              <p className={LABEL}>danger zone</p>
              <p className={cn(HINT, "leading-relaxed")}>
                archived and deleted buckets can be accessed via the header — use archive to hide a
                bucket, or delete to move it to trash.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <TextButton variant="warning" onClick={handleArchive} disabled={pending}>
                  archive
                </TextButton>
                {confirmDelete ? (
                  <>
                    <span className="text-destructive font-ui text-xs">sure?</span>
                    <TextButton variant="destructive" onClick={handleDelete} disabled={pending}>
                      confirm
                    </TextButton>
                    <TextButton onClick={() => setConfirmDelete(false)} disabled={pending}>
                      cancel
                    </TextButton>
                  </>
                ) : (
                  <TextButton
                    variant="destructive"
                    onClick={() => setConfirmDelete(true)}
                    disabled={pending}
                  >
                    delete
                  </TextButton>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {showSave && (
        <div className="border-border flex shrink-0 items-center justify-end gap-3 border-t px-3 py-2.5">
          {!bucket.isOwner && error && (
            <span className="text-destructive font-ui mr-auto text-xs">{error}</span>
          )}
          <TextButton
            variant="primary"
            onClick={handleSave}
            disabled={!values.name.trim() || pending}
          >
            save
          </TextButton>
        </div>
      )}
    </div>
  );
}
