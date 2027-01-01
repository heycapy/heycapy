import type { Count } from "./bucket-counts";

// On paper it is exactly three squares tall, so the list below stays in line
export function BucketHeading({ title, count }: { title: string; count: Count | null }) {
  return (
    <div data-paper-row className="paper:paper-sheet paper:py-0 font-ui px-3 pt-2 pb-3 sm:mx-4">
      <h2 className="paper:leading-[calc(2*var(--paper-cell))] truncate text-2xl font-semibold">
        {title}
      </h2>
      <p className="text-muted-foreground paper:leading-(--paper-cell) min-h-5 text-sm">
        {count && `${count.open} open`}
        {count !== null && count.late > 0 && (
          <span className="text-destructive">{` · ${count.late} late`}</span>
        )}
      </p>
    </div>
  );
}
