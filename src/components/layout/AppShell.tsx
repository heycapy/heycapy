"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Header } from "./Header";
import { DeliveryFailureBanner } from "./DeliveryFailureBanner";
import { PurchaseReturn } from "./PurchaseReturn";
import { NoChannelBanner } from "./NoChannelBanner";
import { SearchDrawer } from "@/components/search/SearchDrawer";
import { MOBILE_MEDIA_QUERY } from "@/constants";
import { useUIStore } from "@/store/ui";
import { useChatStore } from "@/store/chat";
import { useDraftStore } from "@/store/drafts";
import { useTimezoneStore } from "@/store/timezone";
import { TimezoneMoveBanner } from "./TimezoneMoveBanner";
import { BannersProvider } from "./Banners";
import { NewVersionBanner } from "./NewVersionBanner";
import { markReleasesSeenAction } from "@/app/(app)/account-actions";
import { markGuideSeenAction } from "@/app/(app)/guide-actions";
import { lookPickedAction, saveTimezoneIfDefaultAction } from "@/app/(app)/user-settings-actions";
import { useServerEvents } from "@/hooks/useServerEvents";
import { useConnectivity } from "@/hooks/connectivity";
import { useServiceWorker } from "@/hooks/useServiceWorker";
import { useRejections } from "@/hooks/useRejections";
import { useSyncNotice } from "@/hooks/useSyncNotice";
import { useSync } from "@/hooks/useSync";
import { useKeybinds } from "@/hooks/useKeybinds";
import { keybindActions } from "./keybind-actions";
import { PrefixIndicator } from "./PrefixIndicator";
import { FocusExit } from "./FocusExit";
import { CheatSheet } from "./CheatSheet";
import { KeybindsProvider } from "@/components/providers/KeybindsProvider";
import type { StoredKeybinds } from "@/lib/keybinds/schema";
import { useListBackground } from "@/components/looks/LookProvider";
import { useItemPanel } from "@/components/buckets/useItemPanel";
import { useChatDocked } from "@/components/capy/useChatDocked";
import { cn } from "@/lib/utils";
import type { ChannelFailure } from "@/lib/notifications/failures";
import { NOTIFY_STAY } from "@/components/ui/constants";
import { OnceOpen } from "@/components/ui/OnceOpen";
import { notify } from "@/components/ui/notify";
import { HINT_TARGETS } from "@/components/guide/constants";
import { useGuide } from "@/components/guide/useGuide";
import { useTickWhenOpen } from "@/components/guide/useTickWhenOpen";
import { useLayoutStore } from "@/store/layout";
import { usePreloadPanels } from "@/hooks/usePreloadPanels";
import { loadLookPickerDialog, loadSettingsSheet } from "./panels";
import type { TweaksPage } from "./settings-constants";
import type { GuideState, GuideTask } from "@/lib/guide/guide";

const CapyChat = dynamic(() => import("@/components/capy/CapyChat").then((m) => m.CapyChat), {
  ssr: false,
});
const SettingsSheet = dynamic(loadSettingsSheet, { ssr: false });
const LookPickerDialog = dynamic(loadLookPickerDialog, { ssr: false });

type AppShellProps = {
  children: ReactNode;
  email: string;
  userId: number;
  username: string | null;
  avatar: string | null;
  isAdmin: boolean;
  failures: ChannelFailure[];
  hasWorkingChannel: boolean;
  feedbackEnabled: boolean;
  unseenRelease: boolean;
  lookPicked: boolean;
  guide: GuideState;
  appUrl: string | null;
  keybinds: StoredKeybinds;
};

export function AppShell({
  children,
  email,
  userId,
  username,
  avatar,
  isAdmin,
  failures,
  hasWorkingChannel,
  feedbackEnabled,
  unseenRelease,
  lookPicked,
  guide: guideFromServer,
  appUrl,
  keybinds,
}: AppShellProps) {
  const listed = useUIStore((s) => s.itemsLoaded > 0);
  usePreloadPanels(listed);
  const sidePanel = useLayoutStore((s) => s.sidePanel);
  const tweaksOpen = sidePanel === "tweaks";
  const tweaksPage = useLayoutStore((s) => s.tweaksPage);
  const openTweaks = useLayoutStore((s) => s.openTweaks);
  const leaveSidePanel = useLayoutStore((s) => s.leaveSidePanel);
  const closeSidePanel = useLayoutStore((s) => s.closeSidePanel);
  const [releaseUnseen, setReleaseUnseen] = useState(unseenRelease);
  const [pickingLook, setPickingLook] = useState(!lookPicked);
  const { guide, refresh: refreshGuide } = useGuide(guideFromServer);
  const cheatSheetOpen = useLayoutStore((s) => s.cheatSheetOpen);
  useTickWhenOpen(guide, "keyboard_shortcuts", cheatSheetOpen);
  const requestAddItem = useUIStore((s) => s.requestAddItem);
  const openCreateBucket = useUIStore((s) => s.openCreateBucket);
  const requestMembers = useUIStore((s) => s.requestMembers);
  const setChatState = useLayoutStore((s) => s.setChatState);
  const { canDock, docked: chatDocked } = useChatDocked();
  const focusMode = useUIStore((s) => s.focusMode);
  const itemPanel = useItemPanel();
  const background = useListBackground();
  // The item panel moves the list over at any width, so the row being changed stays in sight
  const sideColumn =
    (itemPanel && sidePanel === "item") ||
    (!focusMode && (chatDocked || (canDock && sidePanel !== null)));

  useEffect(() => {
    if (focusMode) setChatState("closed");
  }, [focusMode, setChatState]);

  function goTo(page: TweaksPage | null) {
    openTweaks(page);
    if (page === "getting started") void refreshGuide();
    if (page === "what's new" && releaseUnseen) {
      setReleaseUnseen(false);
      void markReleasesSeenAction();
    }
  }

  const keybindHandlers = keybindActions({
    canDock,
    openTweaks: () => goTo(null),
  });
  useKeybinds(keybinds, keybindHandlers.onAction, keybindHandlers.onEscape);

  const hintToast = useRef<string | number>(undefined);

  function showHint(task: GuideTask) {
    const target = HINT_TARGETS[task.key];
    if (target.kind === "tweaks") goTo(target.page);
    else if (!leaveSidePanel()) return;
    if (target.kind === "add-item") requestAddItem();
    if (target.kind === "new-bucket") openCreateBucket();
    if (target.kind === "bucket-members") requestMembers();
    if (target.kind === "chat") setChatState("open");
    if (hintToast.current !== undefined) notify.dismiss(hintToast.current);
    hintToast.current = notify.info(task.hint, { icon: "map", duration: NOTIFY_STAY });
  }

  function closeLookPicker() {
    setPickingLook(false);
    void lookPickedAction();
  }

  const newVersion = useServerEvents();
  useConnectivity();
  useServiceWorker();
  useSync(userId);
  useRejections();
  useSyncNotice();
  const syncOutdated = useUIStore((s) => s.syncOutdated);
  const banners = (
    <div className="max-w-column mx-auto w-full">
      {(newVersion || syncOutdated) && <NewVersionBanner />}
      {!hasWorkingChannel && <NoChannelBanner onSetUp={() => goTo("push")} />}
      <DeliveryFailureBanner failures={failures} onFix={() => goTo("reminders")} />
      <TimezoneMoveBanner />
    </div>
  );

  useEffect(() => {
    if (guideFromServer.seen || pickingLook) return;
    // The guide opens by itself only on a phone; elsewhere it waits in the menu
    if (window.matchMedia(MOBILE_MEDIA_QUERY).matches) openTweaks("getting started");
    void markGuideSeenAction();
  }, [guideFromServer.seen, pickingLook, openTweaks]);

  useEffect(() => {
    void useUIStore.persist.rehydrate();
    void useChatStore.persist.rehydrate();
    void useDraftStore.persist.rehydrate();
    void useTimezoneStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (listed) void saveTimezoneIfDefaultAction(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, [listed]);

  return (
    <KeybindsProvider keybinds={keybinds}>
      <PurchaseReturn onPaid={() => goTo("credits")} />
      <div
        data-side-column={sideColumn ? (tweaksOpen ? "menu" : "side") : undefined}
        data-paper={background}
        className={cn(
          "paper-page:paper-frame-sheet ease-panel flex min-h-0 flex-1 flex-col transition-[padding] duration-160",
          sideColumn &&
            (tweaksOpen ? "pl-menu-shift" : "hand-left:pr-0 hand-left:pl-side-shift pr-side-shift")
        )}
      >
        {!focusMode && (
          <Header
            tweaksOpen={tweaksOpen}
            onTweaks={() => (tweaksOpen ? leaveSidePanel() : goTo(null))}
            unseenRelease={releaseUnseen}
          />
        )}
        <main className="max-md:scrollbar-hide relative flex flex-1 flex-col overflow-y-auto">
          <BannersProvider banners={banners}>{children}</BannersProvider>
        </main>
      </div>
      <OnceOpen open={tweaksOpen}>
        <SettingsSheet
          open={tweaksOpen}
          page={tweaksPage}
          onPage={goTo}
          onClose={() => closeSidePanel("tweaks")}
          person={{ userId, email, username, avatar }}
          isAdmin={isAdmin}
          feedbackEnabled={feedbackEnabled}
          unseenRelease={releaseUnseen}
          guide={guide}
          onHint={showHint}
        />
      </OnceOpen>
      <OnceOpen open={pickingLook}>
        <LookPickerDialog open={pickingLook} onClose={closeLookPicker} />
      </OnceOpen>
      <SearchDrawer />
      <CheatSheet />
      <PrefixIndicator />
      {focusMode ? <FocusExit /> : <CapyChat appUrl={appUrl} />}
    </KeybindsProvider>
  );
}
