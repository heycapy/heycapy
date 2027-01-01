import { useEffect, useRef, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { pickedThemeAction } from "@/app/(app)/guide-actions";
import { ArchivedBuckets } from "@/components/buckets/ArchivedBuckets";
import { JoinBucket } from "@/components/buckets/JoinBucket";
import { Trash } from "@/components/buckets/Trash";
import { Guide } from "@/components/guide/Guide";
import { useAIStatus } from "@/hooks/useAIStatus";
import type { GuideState, GuideTask } from "@/lib/guide/guide";
import { AccountTab } from "./AccountTab";
import { AITab } from "./AITab";
import { BottomBarSettings } from "./BottomBarSettings";
import { CreditsTab } from "./CreditsTab";
import { Feedback } from "./Feedback";
import { GeneralPage } from "./GeneralPage";
import { KeyboardSettings } from "./KeyboardSettings";
import { LookPage } from "./LookPage";
import { NotificationsTab } from "./NotificationsTab";
import { PersonalityTab } from "./PersonalityTab";
import { SettingsFrame } from "./SettingsFrame";
import { SettingsLoadState } from "./SettingsLoadState";
import { SystemTab } from "./SystemTab";
import { TweaksList, type TweaksPerson } from "./TweaksList";
import { TweaksRows } from "./TweaksRows";
import { CloseWarning, SaveBar } from "./UnsavedChanges";
import { useSettingsForm } from "./useSettingsForm";
import { WhatsNew } from "./WhatsNew";
import { CAPY_PAGES, PAGE_BEFORE, type TweaksPage } from "./settings-constants";

type SettingsSheetProps = {
  open: boolean;
  // null for the list of pages
  page: TweaksPage | null;
  onPage: (page: TweaksPage | null) => void;
  onClose: () => void;
  person: TweaksPerson;
  isAdmin: boolean;
  feedbackEnabled: boolean;
  unseenRelease: boolean;
  guide: GuideState;
  onHint: (task: GuideTask) => void;
};

export function SettingsSheet({
  open,
  page,
  onPage,
  onClose,
  person,
  isAdmin,
  feedbackEnabled,
  unseenRelease,
  guide,
  onHint,
}: SettingsSheetProps) {
  const { theme, setTheme } = useTheme();
  const form = useSettingsForm(open, onClose);
  const aiStatus = useAIStatus();
  // only a hosted server keeps credits, and its status always carries a balance
  const hasCredits =
    aiStatus?.kind === "credits" || (aiStatus?.kind === "own" && aiStatus.credits !== null);
  const content = useRef<HTMLDivElement>(null);
  const shownPage = useRef(page);

  // The pressed row or back button is gone with its page, and the keyboard needs somewhere to go on
  useEffect(() => {
    const before = shownPage.current;
    shownPage.current = page;
    if (!open || before === page) return;
    const panel = content.current?.closest("[data-modal-panel]");
    const row =
      before && (PAGE_BEFORE[before] ?? null) === page
        ? panel?.querySelector<HTMLElement>(`[data-page="${before}"]`)
        : null;
    (row ?? panel?.querySelector<HTMLElement>("[data-panel-back]"))?.focus();
  }, [open, page]);

  function pickTheme(picked: string) {
    setTheme(picked);
    void pickedThemeAction();
  }

  // These save as they change or don't save at all, so they never wait for the settings to load
  const ready: Partial<Record<TweaksPage, ReactNode>> = {
    look: <LookPage theme={theme} setTheme={pickTheme} />,
    "bottom bar": <BottomBarSettings />,
    general: <GeneralPage />,
    keyboard: <KeyboardSettings />,
    "join a bucket": <JoinBucket onJoined={onClose} />,
    archived: <ArchivedBuckets />,
    trash: <Trash />,
    "what's new": <WhatsNew onShowGuide={() => onPage("getting started")} />,
    "getting started": <Guide guide={guide} onHint={onHint} />,
    feedback: <Feedback />,
    credits: hasCredits && <CreditsTab />,
    system: isAdmin && <SystemTab />,
  };
  const channels = (page === "reminders" || (page && PAGE_BEFORE[page] === "reminders")) && page;

  const loaded = (
    <>
      {channels && <NotificationsTab {...form.channels} page={channels} onPage={onPage} />}
      {page === "capy" && (
        <>
          <PersonalityTab {...form.personality} />
          <TweaksRows
            pages={CAPY_PAGES.filter((each) => each !== "credits" || hasCredits)}
            onPage={onPage}
          />
        </>
      )}
      {page === "ai" && <AITab ai={form.ai} pending={form.pending} />}
      {page === "account" && <AccountTab {...form.account} />}
      {form.error && <span className="text-destructive font-ui text-sm">{form.error}</span>}
    </>
  );

  function pageContent() {
    if (page === null) {
      return (
        <TweaksList
          person={person}
          isAdmin={isAdmin}
          feedbackEnabled={feedbackEnabled}
          unseenRelease={unseenRelease}
          guide={guide}
          onPage={onPage}
        />
      );
    }
    if (page in ready) return ready[page];
    if (!form.load.loaded) {
      return <SettingsLoadState failed={form.load.failed} onRetry={form.load.retry} />;
    }
    return loaded;
  }

  return (
    <SettingsFrame
      open={open}
      title={page ?? "tweaks"}
      onBack={page ? () => onPage(PAGE_BEFORE[page] ?? null) : undefined}
      onRequestClose={form.requestClose}
    >
      <div
        key={channels ? "channels" : page}
        ref={content}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5.5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      >
        {pageContent()}
      </div>
      {form.dirty && <SaveBar pending={form.pending} onSave={form.save} onDiscard={form.discard} />}
      {form.confirming && (
        <CloseWarning
          pending={form.pending}
          onSave={form.usernameUnsaved ? null : form.save}
          onDiscard={onClose}
          onKeepEditing={() => {
            form.keepEditing();
            if (form.usernameUnsaved) onPage("account");
          }}
        />
      )}
    </SettingsFrame>
  );
}
