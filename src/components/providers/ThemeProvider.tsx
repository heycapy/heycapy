"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { Toaster } from "sonner";
import type { ReactNode } from "react";
import {
  DEFAULT_THEME,
  TOAST_BOTTOM_OFFSET,
  TOAST_GAP,
  TOAST_PHONE_BOTTOM_OFFSET,
  TOAST_PHONE_MEDIA_QUERY,
  TOAST_PHONE_TOP_ROOM,
  TOAST_SIDE_OFFSET,
  TOAST_SWIPE_DESKTOP,
  TOAST_SWIPE_PHONE,
} from "@/constants";
import { REPLACED_THEMES, THEMES } from "@/components/layout/settings-constants";
import { NOTIFY_LIMIT } from "@/components/ui/constants";
import { useMediaQuery } from "@/hooks/useMediaQuery";

const THEME_IDS = THEMES.map((theme) => theme.id);
const THEME_VALUES = { ...Object.fromEntries(THEME_IDS.map((id) => [id, id])), ...REPLACED_THEMES };

export function ThemeProvider({ children }: { children: ReactNode }) {
  const phone = useMediaQuery(TOAST_PHONE_MEDIA_QUERY);
  return (
    <NextThemesProvider
      attribute="data-theme"
      defaultTheme={DEFAULT_THEME}
      themes={THEME_IDS}
      value={THEME_VALUES}
      disableTransitionOnChange
    >
      {children}
      <Toaster
        position="bottom-center"
        offset={{
          bottom: `${TOAST_BOTTOM_OFFSET}px`,
          left: TOAST_SIDE_OFFSET,
          right: TOAST_SIDE_OFFSET,
        }}
        mobileOffset={{
          bottom: `min(calc(${TOAST_PHONE_BOTTOM_OFFSET}px + env(safe-area-inset-bottom)), calc(100dvh - ${TOAST_PHONE_TOP_ROOM}px))`,
          left: TOAST_SIDE_OFFSET,
          right: TOAST_SIDE_OFFSET,
        }}
        swipeDirections={phone ? TOAST_SWIPE_PHONE : TOAST_SWIPE_DESKTOP}
        visibleToasts={NOTIFY_LIMIT}
        gap={TOAST_GAP}
      />
    </NextThemesProvider>
  );
}
