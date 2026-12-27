import { useState } from "react";
import { usePreventRemove } from "expo-router";
import { Alert } from "react-native";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import type { SyncedItem } from "@heycapy/core/items/list";
import type { NewMutation } from "@heycapy/core/sync/types";
import { TextButton } from "@/components/TextButton";
import { useSync } from "@/sync/SyncProvider";
import { DELETE_ITEM, ITEM_GONE, LEAVE_EDIT, SAVE_FAILED } from "./constants";
import type { Draft } from "./draft";
import { draftOf, editError, editPatch } from "./edit";
import { ItemFields } from "./ItemFields";
import { ItemFormScreen } from "./ItemFormScreen";
import type { Person } from "./people";

type EditItemFormProps = {
  bucket: SyncedBucket;
  people: Person[];
  // As it was when the form was opened
  item: SyncedItem;
  // Deleted or moved away since
  gone: boolean;
  onClose: () => void;
};

export function EditItemForm({ bucket, people, item, gone, onClose }: EditItemFormProps) {
  const { snapshot, change } = useSync();
  const [draft, setDraft] = useState(() => draftOf(item, people));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const patch = editPatch(item, draft, people);
  const changed = Object.keys(patch).length > 0;

  const allowLeaving = usePreventRemove(changed && !leaving, ({ repeat }) => {
    Alert.alert(LEAVE_EDIT.title, LEAVE_EDIT.message, [
      { text: LEAVE_EDIT.stay, style: "cancel" },
      {
        text: LEAVE_EDIT.leave,
        style: "destructive",
        onPress: () => {
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });

  function close() {
    setLeaving(true);
    allowLeaving();
    onClose();
  }

  function update(next: Partial<Draft>) {
    setDraft({ ...draft, ...next });
    setError("");
  }

  async function send(mutation: NewMutation) {
    if (busy) return;
    setBusy(true);
    const saved = await change(mutation);
    setBusy(false);
    if (saved) close();
    else setError(SAVE_FAILED);
  }

  function save() {
    if (gone) return setError(ITEM_GONE);
    const problem = editError(bucket, draft, patch);
    if (problem) return setError(problem);
    if (!changed) return close();
    void send({ type: "item.patch", id: item.id, patch });
  }

  function askToDelete() {
    // One the server never got has no copy in the trash
    const unsent = snapshot?.queue.some(
      ({ sent, mutation }) => !sent && mutation.type === "item.create" && mutation.id === item.id
    );
    Alert.alert(DELETE_ITEM.title, unsent ? DELETE_ITEM.unsent : DELETE_ITEM.message, [
      { text: DELETE_ITEM.keep, style: "cancel" },
      {
        text: DELETE_ITEM.confirm,
        style: "destructive",
        onPress: () => void send({ type: "item.delete", id: item.id }),
      },
    ]);
  }

  return (
    <ItemFormScreen
      heading="edit item"
      submitLabel="save"
      busy={busy}
      error={error}
      onCancel={onClose}
      onSubmit={save}
    >
      <ItemFields bucket={bucket} people={people} draft={draft} onChange={update} onSubmit={save} />
      {!gone && <TextButton label="delete item" destructive onPress={askToDelete} />}
    </ItemFormScreen>
  );
}
