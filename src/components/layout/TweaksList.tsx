import { PersonAvatar } from "@/components/avatar/PersonAvatar";
import { Icon } from "@/components/ui/Icon";
import type { GuideState } from "@/lib/guide/guide";
import { SignOutRow } from "./SignOutRow";
import { TweaksRows } from "./TweaksRows";
import { TWEAKS_GROUPS, type ListedPage, type TweaksPage } from "./settings-constants";

export type TweaksPerson = {
  userId: number;
  email: string;
  username: string | null;
  avatar: string | null;
};

type TweaksListProps = {
  person: TweaksPerson;
  isAdmin: boolean;
  feedbackEnabled: boolean;
  unseenRelease: boolean;
  guide: GuideState;
  onPage: (page: TweaksPage) => void;
};

export function TweaksList({
  person,
  isAdmin,
  feedbackEnabled,
  unseenRelease,
  guide,
  onPage,
}: TweaksListProps) {
  const done = guide.tasks.filter((task) => task.done).length;
  const hidden: ListedPage[] = [];
  if (!isAdmin) hidden.push("system");
  if (!feedbackEnabled) hidden.push("feedback");
  const groups = TWEAKS_GROUPS.map((pages) =>
    pages.filter((page) => !hidden.includes(page))
  ).filter((pages) => pages.length > 0);

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        data-page="account"
        aria-label={`account, ${person.email}`}
        onClick={() => onPage("account")}
        className="font-ui focus-visible:outline-ring flex min-h-15 w-full items-center gap-3 text-left text-sm"
      >
        <span role="img" aria-label="your avatar" className="flex shrink-0">
          <PersonAvatar userId={person.userId} avatar={person.avatar} size={48} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col leading-snug">
          {person.username && <span className="truncate">{person.username}</span>}
          <span className="text-muted-foreground truncate">{person.email}</span>
        </span>
        <Icon name="chevron-right" className="text-muted-foreground mr-3.5 shrink-0" />
      </button>
      {groups.map((pages) => (
        <TweaksRows
          key={pages[0]}
          pages={pages}
          values={{ "getting started": `${done} of ${guide.tasks.length}` }}
          marked={unseenRelease ? "what's new" : undefined}
          onPage={onPage}
        />
      ))}
      <SignOutRow />
    </div>
  );
}
