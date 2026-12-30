import { useEffect, useRef, useState } from "react";
import { usePreventRemove } from "expo-router";
import { Alert } from "react-native";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_STATUS } from "@heycapy/core/items/constants";
import type { SyncedItem } from "@heycapy/core/items/list";
import { useItemActions } from "@/buckets/ItemActionsProvider";
import { useSync } from "@/sync/SyncProvider";
import { ITEM_GONE, LEAVE_EDIT, SAVE_FAILED } from "./constants";
import type { Draft } from "./draft";
import { draftOf, editError, editPatch } from "./edit";
import { ItemDrawer } from "./ItemDrawer";
import type { Person } from "./people";
import { withUrgentTime } from "./urgent-time";

type EditItemFormProps = {
  bucket: SyncedBucket;
  people: Person[];
  // As it was when the drawer was opened
  item: SyncedItem;
  // As it is now, null when it was deleted or moved away since
  current: SyncedItem | null;
  // Makes the drawer as high as it goes
  onExpand: () => void;
  onClose: () => void;
};

export function EditItemForm({
  bucket,
  people,
  item,
  current,
  onExpand,
  onClose,
}: EditItemFormProps) {
  const { snapshot, change } = useSync();
  const settings = snapshot?.reminderSettings;
  const { toggle, remove } = useItemActions();
  const [draft, setDraft] = useState(() => draftOf(item, people));
  const [leaving, setLeaving] = useState(false);
  // Nothing more to save when it closes
  const settled = useRef(false);

  const patch = editPatch(item, draft, people);
  const changed = Object.keys(patch).length > 0;
  const problem = editError(bucket, draft, patch);

  async function save() {
    if (settled.current || !current || !changed || problem !== null) return;
    settled.current = true;
    const saved = await change({ type: "item.patch", id: item.id, patch });
    if (!saved) Alert.alert(SAVE_FAILED);
  }

  // However it is closed: pulled down, the back button or a tapped reminder
  const saveLatest = useRef(save);
  useEffect(() => {
    saveLatest.current = save;
  });
  useEffect(() => () => void saveLatest.current(), []);

  const allowLeaving = usePreventRemove(
    current !== null && problem !== null && !leaving,
    ({ repeat }) => {
      Alert.alert(LEAVE_EDIT.title, `${problem}. ${LEAVE_EDIT.message}`, [
        { text: LEAVE_EDIT.stay, style: "cancel" },
        {
          text: LEAVE_EDIT.leave,
          style: "destructive",
          onPress: () => {
            settled.current = true;
            setLeaving(true);
            repeat();
          },
        },
      ]);
    }
  );

  async function tick(ticked: SyncedItem) {
    if (problem !== null || settled.current) return;
    await save();
    await toggle({ ...ticked, title: draft.title.trim() });
    onClose();
  }

  function deleteItem(deleted: SyncedItem) {
    settled.current = true;
    setLeaving(true);
    allowLeaving();
    void remove(deleted);
    onClose();
  }

  return (
    <ItemDrawer
      bucket={bucket}
      people={people}
      draft={draft}
      settings={settings}
      done={(current ?? item).status === ITEM_STATUS.completed}
      error={current ? problem : ITEM_GONE}
      onChange={(next: Partial<Draft>) =>
        setDraft(
          withUrgentTime(
            draft,
            { ...draft, ...next },
            { bucket, people, settings, now: new Date() }
          )
        )
      }
      onExpand={onExpand}
      onTick={current ? () => void tick(current) : undefined}
      onDelete={current ? () => deleteItem(current) : undefined}
    />
  );
}
