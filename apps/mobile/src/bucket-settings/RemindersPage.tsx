import { FROM_TWEAKS } from "@heycapy/core/buckets/settings";
import { reminderChoices } from "@/item-form/reminder-choices";
import { remindersText } from "@/item-form/reminder-times";
import { MenuRow } from "@/settings/MenuRow";
import { Rows } from "@/settings/Rows";
import { ValueRow } from "@/settings/ValueRow";
import { REPEAT_NAMES } from "@/settings/constants";
import { namedChoices } from "@/settings/named-choices";
import { SAME_AS_TWEAKS } from "./constants";
import type { BucketPageProps } from "./ItemsPage";
import { tweaksChoice } from "./values";

const yesNo = (on: boolean) => (on ? "yes" : "no");

export function RemindersPage({ settings, own, onChange }: BucketPageProps) {
  const { defaultReminders, repeat, overdue } = settings;
  if (!onChange) {
    return (
      <Rows>
        <ValueRow label="early reminder" value={remindersText(own.defaultReminders, false)} />
        <ValueRow label="repeat until it's done" value={REPEAT_NAMES[own.repeat]} />
        <ValueRow label="tell me when it's overdue" value={yesNo(own.overdue)} />
      </Rows>
    );
  }
  const picked = defaultReminders === FROM_TWEAKS ? [] : defaultReminders;
  return (
    <Rows>
      <MenuRow
        label="early reminder"
        value={
          defaultReminders === FROM_TWEAKS ? SAME_AS_TWEAKS : remindersText(defaultReminders, false)
        }
        choices={[
          tweaksChoice(defaultReminders === FROM_TWEAKS, () =>
            onChange({ defaultReminders: FROM_TWEAKS })
          ),
          ...reminderChoices({
            reminders: picked,
            allDay: false,
            onChange: (next) => onChange({ defaultReminders: next }),
          }),
        ]}
      />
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
