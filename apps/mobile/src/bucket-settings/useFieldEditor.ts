import { useEffect, useRef, useState } from "react";
import type { FieldDef } from "@heycapy/core/rules/schemas";
import {
  draftOf,
  fieldsWith,
  isChanged,
  NEW_FIELD,
  savedText,
  type FieldDraft,
} from "./field-draft";
import { NO_FIELD_NAME } from "./constants";

type Removed = { field: FieldDef; place: number };

// One field is open at a time, and is saved when it's left
export function useFieldEditor(fields: FieldDef[], onChange: (fields: FieldDef[]) => void) {
  const [draft, setDraft] = useState<FieldDraft>();
  const [error, setError] = useState<string>();
  const [removed, setRemoved] = useState<Removed>();
  const [saved, setSaved] = useState<string>();

  function open(next: FieldDraft | undefined) {
    setDraft(next);
    setError(undefined);
    setRemoved(undefined);
    setSaved(undefined);
  }

  // What is wrong, if it can't be left like this
  function save(): string | undefined {
    if (!draft || !isChanged(fields, draft)) return;
    const next = fieldsWith(fields, draft);
    if (!next.ok) return next.error;
    onChange(next.fields);
  }

  function leave(pressedSave = false) {
    const said = draft && (pressedSave || isChanged(fields, draft));
    const message = said ? savedText(fields, draft) : undefined;
    const problem = save();
    if (problem) {
      setError(problem);
      return;
    }
    open(undefined);
    setSaved(message);
  }

  // The panel can also be swiped away
  const swiped = useRef(save);
  useEffect(() => {
    swiped.current = save;
  });
  useEffect(() => () => void swiped.current(), []);

  return {
    fields,
    draft,
    error,
    removed: removed?.field.label,
    saved,
    add: () => open(NEW_FIELD),
    edit: (field: FieldDef) => open(draftOf(field)),
    set(patch: Partial<FieldDraft>) {
      setDraft((before) => before && { ...before, ...patch });
      setError(undefined);
    },
    leave: () => leave(),
    // Unlike leaving, which drops a new field without a name
    finish() {
      if (draft?.key === undefined && draft?.name.trim() === "") setError(NO_FIELD_NAME);
      else leave(true);
    },
    remove() {
      const place = fields.findIndex(({ key }) => key === draft?.key);
      open(undefined);
      if (place < 0) return;
      setRemoved({ field: fields[place], place });
      onChange(fields.filter((_, index) => index !== place));
    },
    undo() {
      if (!removed) return;
      setRemoved(undefined);
      const { field, place } = removed;
      onChange([...fields.slice(0, place), field, ...fields.slice(place)]);
    },
    move(keys: string[]) {
      setRemoved(undefined);
      setSaved(undefined);
      onChange([...fields].sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key)));
    },
  };
}

export type FieldEditor = ReturnType<typeof useFieldEditor>;
