import { useState } from "react";
import { HINT } from "@/components/layout/settings-constants";
import { PANEL_ROWS } from "@/components/ui/constants";
import { MenuRow, ValueRow, type MenuChoice } from "@/components/ui/MenuRow";
import { TimePicker } from "@/components/ui/TimePicker";
import { reminderButtonLabel } from "@/lib/notifications/constants";
import { formatSlot } from "@/lib/format-date";
import { toggled } from "@/lib/utils";
import {
  OVERDUE_FIRST_ALERT_DEFAULT_MINS,
  QUICK_REMIND_VALUES,
} from "@heycapy/core/reminders/constants";
import { describeReminder } from "@heycapy/core/reminders/custom";
import { remindersText } from "@heycapy/core/reminders/early";
import type { FollowableSetting } from "@heycapy/core/rules/schemas";
import { REPEAT_OPTIONS } from "../constants";
import { ReminderPicker } from "../ReminderPicker";
import { FIRST_ALERT_MINS, OVERDUE_REPEAT_HOURS, SAME_AS_TWEAKS } from "./constants";
import type { BucketForm } from "./useBucketForm";

const ALL_DAY_AT = "all-day items ring at";
const DEFAULT_RING_AT = "09:00";

const yesNo = (on: boolean) => (on ? "yes" : "no");
const repeatName = (repeat: string) =>
  REPEAT_OPTIONS.find((o) => o.value === repeat)?.label ?? repeat;
const alertName = (mins: number) => describeReminder(mins).replace(/ before$/, "");
const everyName = (hours: number | undefined) =>
  hours === undefined ? "just once" : alertName(hours * 60);

type RemindersPageProps = { form: BucketForm; locked: boolean; clocksDiffer: boolean };

export function RemindersPage({ form, locked, clocksDiffer }: RemindersPageProps) {
  const { values, set, followTweaks, defaults, pending } = form;
  const { defaultReminders, notifyAt, repeat, notifyWhenOverdue, reminderButtons } = values;
  const firstAlert = values.overdueFirstAlertMins ?? OVERDUE_FIRST_ALERT_DEFAULT_MINS;
  const [pickingReminders, setPickingReminders] = useState(false);
  const [pickingTime, setPickingTime] = useState(false);

  const follows = (key: FollowableSetting) => values.followsTweaks.includes(key);
  const note = (key: FollowableSetting) => (follows(key) ? SAME_AS_TWEAKS : undefined);
  const tweaksChoice = (key: FollowableSetting, after?: () => void): MenuChoice[] =>
    defaults
      ? [
          {
            label: SAME_AS_TWEAKS,
            picked: follows(key),
            onPick: () => {
              after?.();
              followTweaks(key);
            },
          },
        ]
      : [];
  const ringAt = notifyAt ? formatSlot(notifyAt) : formatSlot(DEFAULT_RING_AT);
  const buttons = reminderButtons.map(reminderButtonLabel).join(", ") || "only done";

  if (locked) {
    return (
      <div className={PANEL_ROWS}>
        <ValueRow label="early reminder" value={remindersText(defaultReminders)} />
        <ValueRow label={ALL_DAY_AT} value={ringAt} />
        <ValueRow label="repeat until it's done" value={repeatName(repeat)} />
        <ValueRow label="tell me when it's overdue" value={yesNo(notifyWhenOverdue)} />
        <ValueRow label="remind me again in" value={buttons} />
      </div>
    );
  }

  return (
    <>
      <div className={PANEL_ROWS}>
        <MenuRow
          label="early reminder"
          value={remindersText(defaultReminders)}
          note={note("defaultReminders")}
          choices={[
            ...tweaksChoice("defaultReminders", () => setPickingReminders(false)),
            {
              label: "choose…",
              picked: !follows("defaultReminders"),
              onPick: () => setPickingReminders(true),
            },
          ]}
        />
        {pickingReminders && (
          <div className="py-3">
            <ReminderPicker
              untitled
              reminders={defaultReminders}
              disabled={pending}
              onChange={(next) => set("defaultReminders", next)}
            />
          </div>
        )}
        <MenuRow
          label={ALL_DAY_AT}
          value={ringAt}
          note={note("notifyAt")}
          choices={[
            ...tweaksChoice("notifyAt", () => setPickingTime(false)),
            {
              label: "another time…",
              picked: !follows("notifyAt"),
              onPick: () => setPickingTime(true),
            },
          ]}
        />
        {pickingTime && (
          <div className="py-2">
            <TimePicker value={notifyAt} onChange={(v) => set("notifyAt", v)} disabled={pending} />
          </div>
        )}
        <MenuRow
          label="repeat until it's done"
          value={repeatName(repeat)}
          note={note("repeat")}
          choices={[
            ...tweaksChoice("repeat"),
            ...REPEAT_OPTIONS.map((o) => ({
              label: o.label,
              picked: !follows("repeat") && repeat === o.value,
              onPick: () => set("repeat", o.value),
            })),
          ]}
        />
      </div>
      {clocksDiffer && <p className={HINT}>each person gets all-day items on their own clock</p>}

      <div className={PANEL_ROWS}>
        <MenuRow
          label="tell me when it's overdue"
          value={yesNo(notifyWhenOverdue)}
          note={note("overdue")}
          choices={[
            ...tweaksChoice("overdue"),
            ...[true, false].map((on) => ({
              label: yesNo(on),
              picked: !follows("overdue") && notifyWhenOverdue === on,
              onPick: () => set("notifyWhenOverdue", on),
            })),
          ]}
        />
        {notifyWhenOverdue && (
          <>
            <MenuRow
              label="first alert after"
              value={alertName(firstAlert)}
              choices={FIRST_ALERT_MINS.map((mins) => ({
                label: alertName(mins),
                picked: firstAlert === mins,
                onPick: () => set("overdueFirstAlertMins", mins),
              }))}
            />
            <MenuRow
              label="then every"
              value={everyName(values.overdueRepeatHours)}
              choices={OVERDUE_REPEAT_HOURS.map((hours) => ({
                label: everyName(hours),
                picked: values.overdueRepeatHours === hours,
                onPick: () => set("overdueRepeatHours", hours),
              }))}
            />
          </>
        )}
      </div>

      <div className={PANEL_ROWS}>
        <MenuRow
          label="remind me again in"
          value={buttons}
          multi
          choices={QUICK_REMIND_VALUES.map((v) => ({
            label: reminderButtonLabel(v),
            picked: reminderButtons.includes(v),
            onPick: () => set("reminderButtons", toggled(reminderButtons, v)),
          }))}
        />
      </div>
      <p className={HINT}>
        every reminder has a done button, plus these. phone push only fits the first one, ntfy the
        first two
      </p>
    </>
  );
}
