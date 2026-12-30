import { useState } from "react";
import { FROM_TWEAKS } from "@heycapy/core/buckets/settings";
import { WHEN_DUE } from "@heycapy/core/reminders/constants";
import { remindersText } from "@heycapy/core/reminders/early";
import { reminderChoices } from "@/item-form/reminder-choices";
import { clockName } from "@/settings/clock";
import { ClockPicker } from "@/settings/ClockPicker";
import { MenuRow } from "@/settings/MenuRow";
import { Rows } from "@/settings/Rows";
import { ValueRow } from "@/settings/ValueRow";
import { ALL_DAY_AT, REPEAT_NAMES } from "@/settings/constants";
import { namedChoices } from "@/settings/named-choices";
import { SAME_AS_TWEAKS } from "./constants";
import type { BucketPageProps } from "./ItemsPage";
import { tweaksChoice } from "./values";

const yesNo = (on: boolean) => (on ? "yes" : "no");

export function RemindersPage({ settings, own, onChange }: BucketPageProps) {
  const { defaultReminders, notifyAt, repeat, overdue } = settings;
  const [pickingTime, setPickingTime] = useState(false);
  if (!onChange) {
    return (
      <Rows>
        <ValueRow label="early reminder" value={remindersText(own.defaultReminders)} />
        <ValueRow label={ALL_DAY_AT} value={clockName(own.notifyAt)} />
        <ValueRow label="repeat until it's done" value={REPEAT_NAMES[own.repeat]} />
        <ValueRow label="tell me when it's overdue" value={yesNo(own.overdue)} />
      </Rows>
    );
  }
  const picked = defaultReminders === FROM_TWEAKS ? [WHEN_DUE] : defaultReminders;
  return (
    <Rows>
      <MenuRow
        label="early reminder"
        value={defaultReminders === FROM_TWEAKS ? SAME_AS_TWEAKS : remindersText(defaultReminders)}
        choices={[
          tweaksChoice(defaultReminders === FROM_TWEAKS, () =>
            onChange({ defaultReminders: FROM_TWEAKS })
          ),
          ...reminderChoices({
            reminders: picked,
            onChange: (next) => onChange({ defaultReminders: next }),
          }),
        ]}
      />
      <MenuRow
        label={ALL_DAY_AT}
        value={notifyAt === FROM_TWEAKS ? SAME_AS_TWEAKS : clockName(notifyAt)}
        choices={[
          tweaksChoice(notifyAt === FROM_TWEAKS, () => {
            setPickingTime(false);
            onChange({ notifyAt: FROM_TWEAKS });
          }),
          {
            label: "another time…",
            picked: notifyAt !== FROM_TWEAKS,
            onPick: () => setPickingTime(true),
          },
        ]}
      />
      {pickingTime && (
        <ClockPicker
          value={notifyAt === FROM_TWEAKS ? own.notifyAt : notifyAt}
          empty={notifyAt === FROM_TWEAKS}
          onChange={(next) => onChange({ notifyAt: next })}
          onClose={() => setPickingTime(false)}
        />
      )}
      <MenuRow
        label="repeat until it's done"
        value={repeat === FROM_TWEAKS ? SAME_AS_TWEAKS : REPEAT_NAMES[repeat]}
        choices={[
          tweaksChoice(repeat === FROM_TWEAKS, () => onChange({ repeat: FROM_TWEAKS })),
          ...namedChoices(REPEAT_NAMES, repeat, (next) => onChange({ repeat: next })),
        ]}
      />
      <MenuRow
        label="tell me when it's overdue"
        value={overdue === FROM_TWEAKS ? SAME_AS_TWEAKS : yesNo(overdue)}
        choices={[
          tweaksChoice(overdue === FROM_TWEAKS, () => onChange({ overdue: FROM_TWEAKS })),
          ...[true, false].map((on) => ({
            label: yesNo(on),
            picked: overdue === on,
            onPick: () => onChange({ overdue: on }),
          })),
        ]}
      />
    </Rows>
  );
}
