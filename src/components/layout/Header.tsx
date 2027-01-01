import { Icon } from "@/components/ui/Icon";
import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TextButton } from "@/components/ui/TextButton";
import { KeyHint } from "@/components/ui/KeyHint";
import { BarButton } from "@/components/ui/BarButton";
import { currentPlace } from "@/lib/keybinds/navigate";
import { useLayoutStore } from "@/store/layout";
import { useUIStore } from "@/store/ui";
import { logoutAction, logoutEverywhereAction } from "@/app/(app)/actions";
import { clearSignedInState } from "@/store/signedOut";
import { useUnsentChanges } from "@/hooks/useUnsentChanges";
import { Modal, ModalTitle } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import { SyncChip } from "./SyncChip";
import { PersonAvatar } from "@/components/avatar/PersonAvatar";
import { MenuItem, MenuSeparator } from "@/components/ui/MenuItem";
import { MENU_SURFACE } from "@/components/ui/constants";

type HeaderProps = {
  email: string;
  userId: number;
  avatar: string | null;
  onSettingsOpen: () => void;
  onArchiveOpen: () => void;
  onTrashOpen: () => void;
  onJoinOpen: () => void;
  onFeedbackOpen: (() => void) | null;
  onWhatsNewOpen: () => void;
  unseenRelease: boolean;
  onGuideOpen: () => void;
  guideProgress: string;
};

type LogoutScope = "here" | "everywhere";

const LOGOUT_COPY: Record<LogoutScope, { title: string; body: string; action: string }> = {
  here: { title: "log out?", body: "you'll need to log in again.", action: "log out" },
  everywhere: {
    title: "log out everywhere?",
    body: "ends your sessions on every device, including this one.",
    action: "log out everywhere",
  },
};

function LogoutConfirm({
  scope,
  onConfirm,
  onCancel,
}: {
  scope: LogoutScope;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const copy = LOGOUT_COPY[scope];
  const { count: unsent } = useUnsentChanges(true);
  return (
    <Modal
      open
      onClose={onCancel}
      className="shadow-raised top-1/2 w-auto max-w-[calc(100%-2rem)] min-w-[220px] -translate-y-1/2 sm:top-1/2"
    >
      <div className="bg-background border-border rounded-panel border-frame p-5">
        <ModalTitle className="mb-1 text-sm">{copy.title}</ModalTitle>
        <p className="text-muted-foreground font-ui mb-4 text-xs">{copy.body}</p>
        {unsent > 0 && (
          <p role="alert" className="text-destructive font-ui mb-4 text-xs">
            {unsent === 1
              ? "1 change hasn't reached the server and will be lost."
              : `${unsent} changes haven't reached the server and will be lost.`}
          </p>
        )}
        <div className="flex gap-2">
          <TextButton onClick={onConfirm} variant="destructive" className="px-2 py-1">
            {copy.action}
          </TextButton>
          <TextButton onClick={onCancel} className="px-2 py-1">
            cancel
          </TextButton>
        </div>
      </div>
    </Modal>
  );
}

function NewDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("bg-primary size-1.5 shrink-0 rounded-(--dot-radius)", className)}
    />
  );
}

function GlobalMenu({
  email,
  userId,
  avatar,
  onSettings,
  onArchive,
  onTrash,
  onJoin,
  onFeedback,
  onWhatsNew,
  unseenRelease,
  onGuide,
  guideProgress,
}: {
  email: string;
  userId: number;
  avatar: string | null;
  onSettings: () => void;
  onArchive: () => void;
  onTrash: () => void;
  onJoin: () => void;
  onFeedback: (() => void) | null;
  onWhatsNew: () => void;
  unseenRelease: boolean;
  onGuide: () => void;
  guideProgress: string;
}) {
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState<LogoutScope | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const newsId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  function toggle() {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setPos({ top: rect.bottom + 6, left: rect.left });
    setOpen((v) => !v);
  }

  // the menu item is gone once the menu closes, so a dialog opened from it hands focus back here
  function pick(fn: () => void) {
    setOpen(false);
    triggerRef.current?.focus();
    fn();
  }

  return (
    <>
      <div ref={containerRef} className="relative">
        <BarButton
          ref={triggerRef}
          onClick={toggle}
          aria-label="your menu"
          aria-describedby={unseenRelease ? newsId : undefined}
          aria-haspopup="menu"
          aria-expanded={open}
          className="size-11"
        >
          <Icon name="menu" />
        </BarButton>
        {unseenRelease && (
          <>
            <NewDot className="pointer-events-none absolute top-0.5 right-0.5 size-2.5" />
            <span id={newsId} hidden>
              something new
            </span>
          </>
        )}
      </div>

      {confirmLogout && (
        <LogoutConfirm
          scope={confirmLogout}
          onConfirm={() => {
            clearSignedInState();
            void (confirmLogout === "everywhere" ? logoutEverywhereAction() : logoutAction());
          }}
          onCancel={() => setConfirmLogout(null)}
        />
      )}

      {open &&
        createPortal(
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
            <div
              className={cn(
                MENU_SURFACE,
                "fixed z-40 w-max max-w-[calc(100vw-2rem)] min-w-44 py-1 whitespace-nowrap"
              )}
              style={{
                top: pos.top,
                left: pos.left,
              }}
            >
              <div className="text-muted-foreground font-ui flex max-w-72 items-center gap-2.5 px-3 pt-1.5 pb-2 text-xs">
                <span role="img" aria-label="your avatar" className="flex shrink-0">
                  <PersonAvatar userId={userId} avatar={avatar} size={32} />
                </span>
                <span className="truncate">{email}</span>
              </div>
              <MenuSeparator className="mt-0" />
              <MenuItem onClick={() => pick(onSettings)} className="gap-2.5 py-2">
                <Icon name="sliders" />
                tweaks
                <KeyHint action="tweaks" className="ml-auto" />
              </MenuItem>
              <MenuItem onClick={() => pick(onJoin)} className="gap-2.5 py-2">
                <Icon name="user-plus" />
                <span>join a bucket</span>
              </MenuItem>
              <MenuItem onClick={() => pick(onArchive)} className="gap-2.5 py-2">
                <Icon name="archive" />
                archived
              </MenuItem>
              <MenuItem onClick={() => pick(onTrash)} className="gap-2.5 py-2">
                <Icon name="trash" />
                trash
              </MenuItem>
              {onFeedback && (
                <MenuItem onClick={() => pick(onFeedback)} className="gap-2.5 py-2">
                  <Icon name="message" />
                  feedback
                </MenuItem>
              )}
              <MenuItem onClick={() => pick(onWhatsNew)} className="gap-2.5 py-2">
                <Icon name="megaphone" />
                what&apos;s new
                {unseenRelease && (
                  <>
                    <NewDot />
                    <span className="sr-only">(new)</span>
                  </>
                )}
              </MenuItem>
              <MenuItem onClick={() => pick(onGuide)} className="gap-2.5 py-2">
                <Icon name="map" />
                getting started
                <span className="text-muted-foreground">{guideProgress}</span>
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                tone="destructive"
                onClick={() => pick(() => setConfirmLogout("here"))}
                className="gap-2.5 py-2"
              >
                <Icon name="logout" />
                logout
              </MenuItem>
              <MenuItem
                tone="destructive"
                onClick={() => pick(() => setConfirmLogout("everywhere"))}
                className="gap-2.5 py-2"
              >
                <Icon name="logout" />
                logout everywhere
              </MenuItem>
            </div>
          </>,
          document.body
        )}
    </>
  );
}

// Nothing to show on today, which isn't a bucket
function BucketDots() {
  const order = useLayoutStore((s) => s.bucketOrder);
  const activeBucketId = useUIStore((s) => s.activeBucketId);
  const todayOpen = useUIStore((s) => s.todayOpen);
  const requestBucketSettings = useUIStore((s) => s.requestBucketSettings);
  const place = currentPlace(order, activeBucketId, todayOpen);
  if (place === "today") return null;
  return (
    <BarButton
      aria-label="bucket settings"
      onClick={() => requestBucketSettings(place)}
      className="h-11 min-w-11 gap-0"
    >
      <Icon name="more" />
      <KeyHint action="bucket-settings" className="mr-3" />
    </BarButton>
  );
}

export function Header({
  email,
  userId,
  avatar,
  onSettingsOpen,
  onArchiveOpen,
  onTrashOpen,
  onJoinOpen,
  onFeedbackOpen,
  onWhatsNewOpen,
  unseenRelease,
  onGuideOpen,
  guideProgress,
}: HeaderProps) {
  return (
    <header className="max-w-column mx-auto flex w-full items-center gap-2 px-3 pt-3 pb-2 sm:px-7">
      <GlobalMenu
        email={email}
        userId={userId}
        avatar={avatar}
        onSettings={onSettingsOpen}
        onArchive={onArchiveOpen}
        onTrash={onTrashOpen}
        onJoin={onJoinOpen}
        onFeedback={onFeedbackOpen}
        onWhatsNew={onWhatsNewOpen}
        unseenRelease={unseenRelease}
        onGuide={onGuideOpen}
        guideProgress={guideProgress}
      />
      <div className="ml-auto flex items-center gap-2">
        <SyncChip />
        <BucketDots />
      </div>
    </header>
  );
}
