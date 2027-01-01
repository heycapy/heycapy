import { useEffect, useRef } from "react";
import { HINT } from "@/components/layout/settings-constants";
import { ValueRow } from "@/components/ui/MenuRow";
import { PANEL_ROWS } from "@/components/ui/constants";
import { useScrollToFirst } from "@/hooks/useScrollToFirst";
import { FieldsSection } from "../SchemaEditorSections";
import { BLANK_FIELD } from "./constants";
import type { BucketForm } from "./useBucketForm";

export function FieldsPage({ form, locked }: { form: BucketForm; locked: boolean }) {
  const { fields, setFields, unnamedField, pending } = form;
  const body = useRef<HTMLDivElement>(null);
  const scrollToFirst = useScrollToFirst(body);

  useEffect(() => {
    if (unnamedField !== undefined) scrollToFirst(`[data-field-idx="${unnamedField}"]`);
  }, [unnamedField, scrollToFirst]);

  if (locked) {
    return (
      <>
        <div className={PANEL_ROWS}>
          {fields.map((field) => (
            <ValueRow key={field.key} label={field.label} value={field.type} />
          ))}
        </div>
        {fields.length === 0 && <p className={HINT}>items here have a title and a date</p>}
      </>
    );
  }

  return (
    <div ref={body}>
      <FieldsSection
        fields={fields}
        errorIdx={unnamedField}
        onAdd={() => setFields((prev) => [...prev, { ...BLANK_FIELD }])}
        onRemove={(i) => setFields((prev) => prev.filter((_, idx) => idx !== i))}
        onUpdate={(i, patch) =>
          setFields((prev) => prev.map((f, idx) => (idx === i ? { ...f, ...patch } : f)))
        }
        onMove={(from, to) =>
          setFields((prev) => {
            const next = [...prev];
            const [moved] = next.splice(from, 1);
            next.splice(to, 0, moved);
            return next;
          })
        }
        disabled={pending}
      />
    </div>
  );
}
