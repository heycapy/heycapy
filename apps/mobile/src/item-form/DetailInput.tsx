import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { withReminder } from "@heycapy/core/reminders/custom";
import { deadlineDate } from "@heycapy/core/time/editor";
import { CustomReminder } from "./CustomReminder";
import { CustomRepeat } from "./CustomRepeat";
import { remindersOf } from "./details";
import type { Draft } from "./draft";
import type { CustomId } from "./menus";
import type { Person } from "./people";
import { reminderMoment, remindsYou, type ReminderTimes } from "./reminder-times";
import { withPickedDue, withPickedRepeat } from "./title";
import { allDay, type When } from "./when";
import { WhenPanel } from "./WhenPanel";
import type { WhenId } from "./WhenTools";

export type InputId = WhenId | CustomId;

type DetailInputProps = {
  id: InputId;
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  // The clock its date is read on
  zone: string;
  timeOf: ReminderTimes;
  onChange: (changed: Partial<Draft>) => void;
  onClose: () => void;
};

// What a row or a menu has no room for
export function DetailInput({
  id,
  bucket,
  people,
  draft,
  zone,
  timeOf,
  onChange,
  onClose,
}: DetailInputProps) {
  const pick = (due: When) => onChange(withPickedDue(draft, due, zone));
  switch (id) {
    case "calendar":
    case "clock":
      return (
        <WhenPanel
          key={id}
          mode={id === "calendar" ? "date" : "time"}
          value={draft.due}
          zone={zone}
          time="optional"
          onChange={pick}
          onClose={onClose}
          clear={
            id === "calendar"
              ? { label: "no date", onPress: () => pick("") }
              : { label: "no time", onPress: () => pick(draft.due && allDay(draft.due, zone)) }
          }
        />
      );
    case "custom repeat":
      return (
        draft.recurring && (
          <CustomRepeat
            value={draft.recurring}
            day={deadlineDate(draft.due, zone)}
            onChange={(recurring) => onChange(withPickedRepeat(draft, recurring, zone, new Date()))}
            onClose={onClose}
          />
        )
      );
    case "custom reminder": {
      const reminders = remindersOf(bucket, draft);
      const who = remindsYou(people, draft.assigned) ? "you" : "them";
      return (
        <CustomReminder
          reminders={reminders}
          says={(mins) => {
            const time = timeOf(mins);
            return time ? `reminds ${who} ${reminderMoment(time)}` : "";
          }}
          onAdd={(mins) => {
            onChange({ reminders: withReminder(reminders, mins) });
            onClose();
          }}
          onClose={onClose}
        />
      );
    }
  }
}
