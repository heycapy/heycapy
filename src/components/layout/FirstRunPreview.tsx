import { LookPreview } from "@/components/looks/LookPreview";
import type { Look } from "@/components/looks/constants";
import { HINT, LABEL } from "./settings-constants";

export function FirstRunPreview({ look }: { look: Look }) {
  return (
    <aside
      aria-label="preview"
      className="border-border flex w-80 shrink-0 flex-col gap-2 border-l px-4 py-4"
    >
      <span className={LABEL}>preview</span>
      <div className="border-border rounded-panel border border-dashed p-1.5">
        <LookPreview look={look} />
      </div>
      <p className={HINT}>this is only a preview of how heycapy will look.</p>
    </aside>
  );
}
