import { useId } from "react";
import { BUCKET_NAME_MAX_LENGTH } from "@/constants";
import { LABEL, INPUT } from "@/components/layout/settings-constants";
import { Icon } from "@/components/ui/Icon";
import { charCountColor } from "@/components/ui/input";
import { PANEL_ROW, PANEL_ROWS } from "@/components/ui/constants";
import { cn } from "@/lib/utils";
import { remindersText } from "@heycapy/core/reminders/early";
import { BUCKET_PAGES, PAGE_ICONS, SAME_AS_TWEAKS, SORT_NAMES, type BucketPage } from "./constants";
import { RemoveRows } from "./RemoveRows";
import type { BucketForm } from "./useBucketForm";

type BucketListProps = {
  form: BucketForm;
  owned: boolean;
  onPage: (page: BucketPage) => void;
};

export function BucketList({ form, owned, onPage }: BucketListProps) {
  const { values, set, pending } = form;
  const nameId = useId();
  const summary: Partial<Record<BucketPage, string>> = {
    items: SORT_NAMES[values.sortBy],
    fields: String(form.fields.length),
    reminders: values.followsTweaks.includes("defaultReminders")
      ? SAME_AS_TWEAKS
      : remindersText(values.defaultReminders),
  };
  const groups = [BUCKET_PAGES.slice(0, -1), BUCKET_PAGES.slice(-1)];

  return (
    <>
      {owned && (
        <div className="flex flex-col gap-1">
          <label htmlFor={nameId} className={LABEL}>
            name
          </label>
          <input
            id={nameId}
            type="text"
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
            maxLength={BUCKET_NAME_MAX_LENGTH}
            disabled={pending}
            className={INPUT}
          />
          {values.name.length > 0 && (
            <span
              aria-hidden
              className={cn(
                "font-ui text-2xs self-end",
                charCountColor(values.name.length, BUCKET_NAME_MAX_LENGTH)
              )}
            >
              {values.name.length}/{BUCKET_NAME_MAX_LENGTH}
            </span>
          )}
        </div>
      )}
      {groups.map((pages) => (
        <div key={pages[0]} className={cn(PANEL_ROWS, "mb-0")}>
          {pages.map((page) => (
            <button
              key={page}
              type="button"
              data-page={page}
              onClick={() => onPage(page)}
              className={PANEL_ROW}
            >
              <Icon name={PAGE_ICONS[page]} className="text-muted-foreground shrink-0" />
              <span className="flex-1">{page}</span>
              {summary[page] && <span className="text-muted-foreground">{summary[page]}</span>}
              <Icon name="chevron-right" className="text-muted-foreground shrink-0" />
            </button>
          ))}
        </div>
      ))}
      <RemoveRows owned={owned} pending={pending} onRemove={form.remove} />
    </>
  );
}
