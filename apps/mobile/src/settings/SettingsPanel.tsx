import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { BackHandler } from "react-native";
import { useBucketPanel } from "@/bucket-settings/BucketPanel";
import { SidePanel } from "@/components/SidePanel";
import { useAlarmTap } from "@/reminders/useAlarmTap";
import { useReminderTap } from "@/reminders/useReminderTap";
import type { Page } from "./constants";
import { pageBefore } from "./pages-order";
import { Settings } from "./Settings";

type Panel = { open: () => void; close: () => void };
const Context = createContext<Panel | null>(null);

export function useSettingsPanel(): Panel {
  const value = use(Context);
  if (!value) throw new Error("useSettingsPanel needs a SettingsPanel above it");
  return value;
}

export function SettingsPanel({ children }: PropsWithChildren) {
  const { close: closeBucket } = useBucketPanel();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState<Page>();
  const panel = useMemo(() => ({ open: () => setOpen(true), close: () => setOpen(false) }), []);

  const closeBoth = useCallback(() => {
    panel.close();
    closeBucket();
  }, [panel, closeBucket]);
  useReminderTap(closeBoth);
  useAlarmTap(closeBoth);

  useEffect(() => {
    if (!open) return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (page) setPage(pageBefore(page));
      else panel.close();
      return true;
    });
    return () => listener.remove();
  }, [open, page, panel]);

  return (
    <Context value={panel}>
      <SidePanel
        side="left"
        swipes
        open={open}
        panel={<Settings page={page} onPage={setPage} onClose={panel.close} />}
        onOpenChange={setOpen}
        // It opens on the list of pages again
        onClosed={() => setPage(undefined)}
      >
        {children}
      </SidePanel>
    </Context>
  );
}
