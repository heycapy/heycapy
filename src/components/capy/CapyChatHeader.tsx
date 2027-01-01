import { CAPY_NAME } from "@/constants";
import { TextButton } from "@/components/ui/TextButton";
import { CloseButton } from "@/components/ui/CloseButton";
import { PANEL_HEADER } from "@/components/ui/constants";
import { HEADER_H } from "./chatTypes";
import { cn } from "@/lib/utils";
import { IconButton } from "@/components/ui/IconButton";

type Props = {
  fullscreen: boolean;
  minimized: boolean;
  docked?: boolean;
  onClose: () => void;
  closeHidden?: boolean;
  onMinimize?: () => void;
  onFullscreen?: () => void;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onHistoryOpen: () => void;
  onNewChat: () => void;
};

export function CapyChatHeader({
  fullscreen,
  minimized,
  docked = false,
  onClose,
  closeHidden,
  onMinimize,
  onFullscreen,
  sidebarOpen,
  onToggleSidebar,
  onHistoryOpen,
  onNewChat,
}: Props) {
  return (
    <div
      style={docked ? undefined : { height: HEADER_H }}
      className={cn(
        "select-none",
        docked ? PANEL_HEADER : "border-border bg-card border-b-frame flex items-center gap-1 px-2"
      )}
    >
      {fullscreen && onToggleSidebar && (
        <IconButton
          icon={sidebarOpen ? "sidebar-close" : "sidebar-open"}
          onClick={() => onToggleSidebar()}
          aria-label={sidebarOpen ? "Hide history" : "Show history"}
          aria-expanded={sidebarOpen}
          className="flex h-6 w-6 items-center justify-center"
        />
      )}

      <span
        className={cn(
          "flex-1 truncate",
          docked ? "font-ui text-xl font-semibold" : "font-display pl-1 text-xs"
        )}
      >
        {CAPY_NAME}
      </span>

      {!fullscreen && (
        <TextButton icon="clock" variant="ghost" onClick={() => onHistoryOpen()} className="px-1">
          history
        </TextButton>
      )}

      <TextButton
        icon="plus"
        iconLabel="new chat"
        variant="ghost"
        onClick={() => onNewChat()}
        className="px-1"
      >
        new
      </TextButton>

      {onMinimize && !fullscreen && (
        <IconButton
          icon="minus"
          onClick={() => onMinimize()}
          className="flex h-6 w-6 items-center justify-center"
          aria-label={minimized ? "Expand" : "Collapse"}
        />
      )}
      {onFullscreen && (
        <IconButton
          icon={fullscreen ? "collapse" : "expand"}
          onClick={() => onFullscreen()}
          className="flex h-6 w-6 items-center justify-center"
          aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
        />
      )}
      <span className={cn(closeHidden && "sr-only")}>
        <CloseButton onClick={() => onClose()} aria-label="close chat" className="px-1" />
      </span>
    </div>
  );
}
