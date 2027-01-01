import { Icon } from "@/components/ui/Icon";
import { NewDot } from "@/components/ui/NewDot";
import { PANEL_ROW, PANEL_ROWS } from "@/components/ui/constants";
import { cn } from "@/lib/utils";
import type { TweaksPage } from "./settings-constants";

type TweaksRowsProps<T extends TweaksPage> = {
  pages: readonly T[];
  values?: Partial<Record<TweaksPage, string>>;
  // Has something not seen yet
  marked?: TweaksPage;
  onPage: (page: TweaksPage) => void;
};

export function TweaksRows<T extends TweaksPage>({
  pages,
  values = {},
  marked,
  onPage,
}: TweaksRowsProps<T>) {
  return (
    <div className={cn(PANEL_ROWS, "mb-0")}>
      {pages.map((page) => (
        <button
          key={page}
          type="button"
          data-page={page}
          onClick={() => onPage(page)}
          className={cn(PANEL_ROW, page === "keyboard" && "no-fine-pointer:hidden")}
        >
          <span className="flex-1">{page}</span>
          {marked === page && (
            <>
              <NewDot />
              <span className="sr-only">(new)</span>
            </>
          )}
          {values[page] && <span className="text-muted-foreground">{values[page]}</span>}
          <Icon name="chevron-right" className="text-muted-foreground shrink-0" />
        </button>
      ))}
    </div>
  );
}
