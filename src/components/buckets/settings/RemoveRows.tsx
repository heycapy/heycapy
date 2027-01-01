import { useState } from "react";
import { ConfirmRow } from "@/components/layout/ConfirmRow";
import { PANEL_ROW, PANEL_ROWS } from "@/components/ui/constants";
import { cn } from "@/lib/utils";
import type { Removal } from "./useBucketForm";

type RemoveRowsProps = {
  owned: boolean;
  pending: boolean;
  onRemove: (how: Removal) => void;
};

const QUESTIONS = {
  delete: "delete this bucket? it goes to the trash",
  leave: "leave? you'll lose access",
} as const;

export function RemoveRows({ owned, pending, onRemove }: RemoveRowsProps) {
  const [confirming, setConfirming] = useState<keyof typeof QUESTIONS | null>(null);

  if (confirming) {
    return (
      <div className={cn(PANEL_ROWS, "py-3")}>
        <ConfirmRow
          text={QUESTIONS[confirming]}
          disabled={pending}
          onConfirm={() => onRemove(confirming)}
          onCancel={() => setConfirming(null)}
        />
      </div>
    );
  }

  return (
    <div className={PANEL_ROWS}>
      {owned ? (
        <>
          <button
            type="button"
            className={PANEL_ROW}
            disabled={pending}
            onClick={() => onRemove("archive")}
          >
            archive
          </button>
          <button
            type="button"
            className={cn(PANEL_ROW, "text-destructive")}
            disabled={pending}
            onClick={() => setConfirming("delete")}
          >
            delete
          </button>
        </>
      ) : (
        <button
          type="button"
          className={cn(PANEL_ROW, "text-destructive")}
          disabled={pending}
          onClick={() => setConfirming("leave")}
        >
          leave bucket
        </button>
      )}
    </div>
  );
}
