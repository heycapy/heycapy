import { Icon } from "@/components/ui/Icon";
import { PANEL_ROW, PANEL_ROWS } from "@/components/ui/constants";
import { OWNER_ADVANCED_PAGES, type BucketPage } from "./constants";

type AdvancedListProps = { owned: boolean; onPage: (page: BucketPage) => void };

export function AdvancedList({ owned, onPage }: AdvancedListProps) {
  const pages = owned ? OWNER_ADVANCED_PAGES : OWNER_ADVANCED_PAGES.slice(0, 1);
  return (
    <div className={PANEL_ROWS}>
      {pages.map((page) => (
        <button
          key={page}
          type="button"
          data-page={page}
          onClick={() => onPage(page)}
          className={PANEL_ROW}
        >
          <span className="flex-1">{page}</span>
          <Icon name="chevron-right" className="text-muted-foreground shrink-0" />
        </button>
      ))}
    </div>
  );
}
