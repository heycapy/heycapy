import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  archiveBucketAction,
  deleteBucketAction,
  getBucketDefaultsAction,
  getNotifAvailabilityAction,
  leaveBucketAction,
  updateBucketSchemaAction,
  updateBucketTelegramConfigAction,
  updateBucketSettingsAction,
  updateMyChannelsAction,
} from "@/app/(app)/actions";
import { SETTINGS_PARTLY_LOADED } from "@/components/layout/settings-constants";
import { UNSAVED_OFFLINE } from "@/hooks/constants";
import type { ViewerBucket } from "@/lib/buckets/access";
import { memberChannels } from "@heycapy/core/rules/parse";
import type {
  FieldDef,
  FollowableSetting,
  MemberChannels,
  NotificationDefaults,
} from "@heycapy/core/rules/schemas";
import { parseDurationToDays } from "@heycapy/core/time/duration";
import type { TelegramBotConfig } from "../constants";
import {
  parseBucketSettings,
  savedFields,
  savedSettingsKey,
  savedTelegramConfig,
  type BucketSettingsValues,
} from "../parseBucketSettings";

type NotifAvailability = Awaited<ReturnType<typeof getNotifAvailabilityAction>>;

export type Removal = "archive" | "delete" | "leave";

const FOLLOWED_BY: Partial<Record<keyof BucketSettingsValues, FollowableSetting>> = {
  defaultReminders: "defaultReminders",
  notifyAt: "notifyAt",
  repeat: "repeat",
  notifyWhenOverdue: "overdue",
  overdueRepeatHours: "overdue",
  overdueFirstAlertMins: "overdue",
};

function fromTweaks(key: FollowableSetting, defaults: NotificationDefaults) {
  if (key !== "overdue") return { [key]: defaults[key] };
  return {
    notifyWhenOverdue: defaults.notifyWhenOverdue,
    overdueRepeatHours: defaults.overdueRepeatHours,
    overdueFirstAlertMins: defaults.overdueFirstAlertMins,
  };
}

function formFrom(bucket: ViewerBucket) {
  return {
    values: parseBucketSettings(bucket),
    channels: memberChannels(bucket.myChannels),
    fields: savedFields(bucket.fieldSchema),
    telegram: savedTelegramConfig(bucket.telegramConfig),
  };
}

// Mounted fresh on every open, so the form always starts from the saved settings
export function useBucketForm(
  bucket: ViewerBucket,
  { onClose, onUnnamedField }: { onClose: () => void; onUnnamedField: () => void }
) {
  const router = useRouter();
  const [form, setForm] = useState(() => formFrom(bucket));
  const [start, setStart] = useState(() => JSON.stringify(form));
  const dirty = JSON.stringify(form) !== start;
  // A save closes the form before the saved bucket arrives, so opening it again at once can start
  // from the old settings; take the saved ones up when they land, unless they'd replace an edit
  const saved = savedSettingsKey(bucket);
  const [shownSaved, setShownSaved] = useState(saved);
  if (saved !== shownSaved) {
    const next = formFrom(bucket);
    setShownSaved(saved);
    if (!dirty) {
      setForm(next);
      setStart(JSON.stringify(next));
    }
  }
  const [unnamedField, setUnnamedField] = useState<number>();
  const [error, setError] = useState("");
  const [availability, setAvailability] = useState<NotifAvailability>();
  const [defaults, setDefaults] = useState<Awaited<ReturnType<typeof getBucketDefaultsAction>>>();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    const failed = () => {
      if (!cancelled) setError(SETTINGS_PARTLY_LOADED);
    };
    getNotifAvailabilityAction().then((result) => {
      if (!cancelled) setAvailability(result);
    }, failed);
    getBucketDefaultsAction().then((result) => {
      if (!cancelled) setDefaults(result);
    }, failed);
    return () => {
      cancelled = true;
    };
  }, []);

  const { values, channels, fields, telegram } = form;

  function set<K extends keyof BucketSettingsValues>(key: K, value: BucketSettingsValues[K]) {
    const followed = FOLLOWED_BY[key];
    setForm((prev) => ({
      ...prev,
      values: {
        ...prev.values,
        [key]: value,
        followsTweaks: prev.values.followsTweaks.filter((k) => k !== followed),
      },
    }));
  }

  function followTweaks(key: FollowableSetting) {
    if (!defaults) return;
    setForm((prev) => ({
      ...prev,
      values: {
        ...prev.values,
        ...fromTweaks(key, defaults.rules),
        followsTweaks: [...prev.values.followsTweaks.filter((k) => k !== key), key],
      },
    }));
  }

  function setChannels(next: MemberChannels) {
    setForm((prev) => ({ ...prev, channels: next }));
  }

  function setFields(change: (prev: FieldDef[]) => FieldDef[]) {
    setUnnamedField(undefined);
    setForm((prev) => ({ ...prev, fields: change(prev.fields) }));
  }

  function setTelegram(next: TelegramBotConfig) {
    setForm((prev) => ({ ...prev, telegram: next }));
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

  // The fields and the telegram buttons are saved on their own, and only when they changed
  async function saveOwned() {
    const before = JSON.parse(start) as typeof form;
    const changed = (key: "fields" | "telegram") =>
      JSON.stringify(form[key]) !== JSON.stringify(before[key]);

    const result = await updateBucketSettingsAction(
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
    if (!result.ok) return result;
    if (changed("fields")) {
      const saved = await updateBucketSchemaAction(bucket.id, { fields });
      if (!saved.ok) return saved;
    }
    return changed("telegram") ? updateBucketTelegramConfigAction(bucket.id, telegram) : result;
  }

  function save() {
    const unnamed = fields.findIndex((field) => !field.label.trim());
    if (unnamed !== -1) {
      setUnnamedField(unnamed);
      return onUnnamedField();
    }
    run(async () => {
      const result = await (bucket.isOwner
        ? saveOwned()
        : updateMyChannelsAction(bucket.id, channels));
      if (result.ok) onClose();
      else setError(result.error);
    });
  }

  function remove(how: Removal) {
    run(async () => {
      if (how === "leave") {
        const result = await leaveBucketAction(bucket.id);
        if (!result.ok) return setError(result.error);
      } else {
        await (how === "archive" ? archiveBucketAction : deleteBucketAction)(bucket.id);
      }
      router.refresh();
      onClose();
    });
  }

  return {
    values,
    channels,
    set,
    followTweaks,
    setChannels,
    fields,
    setFields,
    unnamedField,
    telegram,
    setTelegram,
    defaults,
    availability,
    error,
    pending,
    dirty,
    nameMissing: !values.name.trim(),
    save,
    discard: () => setForm(JSON.parse(start) as typeof form),
    remove,
  };
}

export type BucketForm = ReturnType<typeof useBucketForm>;
