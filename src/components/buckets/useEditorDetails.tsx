import { useRef } from "react";
import { TimeField } from "@/components/ui/TimeField";
import { dateShortcuts } from "@heycapy/core/items/edit-draft";
import type { BucketMember } from "@/lib/buckets/members";
import type { FieldDef, StatusDef } from "@heycapy/core/rules/schemas";
import { assigneeLabel, mentionAssignees } from "./assignee";
import { buildDetails, type DetailsInput } from "./detailRegistry";
import { fieldChips } from "./fieldChipText";
import { ItemAssigneeField, type AssigneeChoice } from "./ItemAssigneeField";
import { ItemDateChip } from "./ItemDateChip";
import { ItemTimeHints } from "./ItemTimeHints";
import type { useEditorExit } from "./useEditorExit";
import { useHashPicker } from "./useHashPicker";
import type { InlineDraftState } from "./useInlineDraft";

type EditorDetailsOptions = {
  state: InlineDraftState;
  exit: ReturnType<typeof useEditorExit>;
  saveDisabled?: boolean;
  withStatus: boolean;
  bucketId: number;
  members: BucketMember[];
  statuses: StatusDef[];
  fields: FieldDef[];
  bucketReminders: number[];
  onEnter: () => void;
};

// What an item can be given besides its title and notes, for the row in the list and the side panel
export function useEditorDetails({
  state,
  exit,
  saveDisabled,
  withStatus,
  bucketId,
  members,
  statuses,
  fields,
  bucketReminders,
  onEnter,
}: EditorDetailsOptions) {
  const { draft, draftRef, update, clock, time, datePart } = state;
  const choice: AssigneeChoice = {
    bucketId,
    members,
    value: draft.assigneeIds,
    onChange: state.changeAssignees,
  };
  const shared = members.length > 1;
  const assigneeName = shared ? assigneeLabel(members, draft.assigneeIds) : "everyone";
  const mention = shared
    ? {
        members,
        onPick: (userId: number | null) =>
          state.changeAssignees(mentionAssignees(members, draftRef.current.assigneeIds, userId)),
      }
    : undefined;
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const detailsInput: DetailsInput = {
    dateSlot: (
      <>
        <ItemDateChip value={datePart} zone={clock.zone} onChange={state.pickDay} />
        {datePart && (
          <TimeField value={time} onChange={state.pickClock} timezone={clock.zone} allowAllDay />
        )}
      </>
    ),
    quickDates: dateShortcuts(new Date(), clock.zone).map(({ label, value }) => ({
      label,
      pick: () => state.pickDay(value),
    })),
    datePart,
    clock: shared && (
      <ItemTimeHints
        choice={choice}
        deadline={draft.deadline}
        clock={clock}
        reminders={draft.reminders ?? bucketReminders}
        onPickClock={state.pickZone}
      />
    ),
    withStatus,
    status: draft.status,
    statuses,
    recurring: draft.recurring,
    reminders: draft.reminders,
    bucketReminders,
    assignee: shared
      ? {
          label: assigneeName,
          set: assigneeName !== "everyone",
          field: <ItemAssigneeField choice={choice} />,
          clear: () => state.changeAssignees(members.map((m) => m.userId)),
        }
      : undefined,
    fieldChips: fieldChips(fields, draft.properties, exit.attempted),
    onFieldChange: state.setProperty,
    onFieldClear: state.clearProperty,
    onStatusChange: (status) => update({ ...draft, status }),
    onRecurringChange: state.changeRepeat,
    onRemindersChange: (reminders) => update({ ...draft, reminders }),
    urgent: draft.urgent,
    onUrgentChange: state.changeUrgent,
  };
  const picker = useHashPicker({
    entries: buildDetails(detailsInput),
    datePart,
    zone: clock.zone,
    fields,
    draftRef,
    titleRef,
    pickDay: state.pickDay,
    pickClock: state.pickClock,
  });
  const submit = () => picker.submit(onEnter, !!saveDisabled);

  return { detailsInput, picker, mention, titleRef, submit };
}
