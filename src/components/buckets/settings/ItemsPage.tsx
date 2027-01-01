import { useState } from "react";
import { SwitchRow } from "@/components/layout/SwitchRow";
import { HINT } from "@/components/layout/settings-constants";
import { DurationInput } from "@/components/ui/DurationInput";
import { PANEL_ROWS } from "@/components/ui/constants";
import { MenuRow, ValueRow } from "@/components/ui/MenuRow";
import { NEW_ITEM_DUE_CHOICES, RECURRENCE_NAMES, RECURRENCE_NOTES, SORT_NAMES } from "./constants";
import type { BucketForm } from "./useBucketForm";

const yesNo = (on: boolean) => (on ? "yes" : "no");

function namedChoices<K extends string>(
  names: Record<K, string>,
  picked: K,
  onPick: (key: K) => void
) {
  return (Object.keys(names) as K[]).map((key) => ({
    label: names[key],
    picked: key === picked,
    onPick: () => onPick(key),
  }));
}

export function ItemsPage({ form, locked }: { form: BucketForm; locked: boolean }) {
  const { values, set, pending } = form;
  const { sortBy, recurrenceMode, defaultDeadlineOffset: due } = values;
  const [typing, setTyping] = useState(false);
  const custom = !NEW_ITEM_DUE_CHOICES.some((choice) => choice === due);
  const dueText = due ? `in ${due}` : "no date";

  if (locked) {
    return (
      <>
        <div className={PANEL_ROWS}>
          <ValueRow label="sort by" value={SORT_NAMES[sortBy]} />
          <ValueRow label="show done items" value={yesNo(values.showCompleted)} />
          <ValueRow label="repeating items" value={RECURRENCE_NAMES[recurrenceMode]} />
          <ValueRow label="new items are due" value={dueText} />
          <ValueRow label="read only" value={yesNo(values.readonly)} />
        </div>
        <p className={HINT}>{RECURRENCE_NOTES[recurrenceMode]}</p>
      </>
    );
  }

  return (
    <>
      <div className={PANEL_ROWS}>
        <MenuRow
          label="sort by"
          value={SORT_NAMES[sortBy]}
          choices={namedChoices(SORT_NAMES, sortBy, (key) => set("sortBy", key))}
        />
        {sortBy === "manual" && (
          <SwitchRow
            label="drag to reorder"
            on={values.drag}
            onChange={(on) => set("drag", on)}
            disabled={pending}
          />
        )}
        <SwitchRow
          label="show done items"
          on={values.showCompleted}
          onChange={(on) => set("showCompleted", on)}
          disabled={pending}
        />
        <MenuRow
          label="repeating items"
          value={RECURRENCE_NAMES[recurrenceMode]}
          choices={namedChoices(RECURRENCE_NAMES, recurrenceMode, (key) =>
            set("recurrenceMode", key)
          )}
        />
        <MenuRow
          label="new items are due"
          value={dueText}
          choices={[
            ...NEW_ITEM_DUE_CHOICES.map((choice) => ({
              label: choice ? `in ${choice}` : "no date",
              picked: !typing && due === choice,
              onPick: () => {
                setTyping(false);
                set("defaultDeadlineOffset", choice);
              },
            })),
            { label: "another…", picked: typing || custom, onPick: () => setTyping(true) },
          ]}
        />
        <SwitchRow
          label="read only"
          on={values.readonly}
          onChange={(on) => set("readonly", on)}
          disabled={pending}
        />
      </div>
      {(typing || custom) && (
        <DurationInput
          value={due}
          onChange={(v) => {
            // keeps the box open while what's typed passes through one of the ready choices
            setTyping(true);
            set("defaultDeadlineOffset", v);
          }}
          placeholder="e.g. 7 days, 2 weeks"
          disabled={pending}
        />
      )}
      <p className={HINT}>{RECURRENCE_NOTES[recurrenceMode]}</p>
    </>
  );
}
