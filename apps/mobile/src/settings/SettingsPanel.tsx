import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { BackHandler, StyleSheet, useWindowDimensions, View } from "react-native";
import DrawerLayout, {
  DrawerPosition,
  DrawerState,
  type DrawerLayoutMethods,
} from "react-native-gesture-handler/ReanimatedDrawerLayout";
import { useAlarmTap } from "@/reminders/useAlarmTap";
import { useReminderTap } from "@/reminders/useReminderTap";
import { useColors } from "@/theme/ThemeProvider";
import {
  PANEL_MAX_WIDTH,
  PANEL_PART,
  PANEL_SWIPE_DISTANCE,
  PANEL_SWIPE_PART,
  type Page,
} from "./constants";
import { pageBefore } from "./pages-order";
import { Settings } from "./Settings";

type Panel = { open: () => void; close: () => void };
const Context = createContext<Panel | null>(null);

export function useSettingsPanel(): Panel {
  const value = use(Context);
  if (!value) throw new Error("useSettingsPanel needs a SettingsPanel above it");
  return value;
}

// Slides in from the right over a part of the screen, opened by swiping left too
export function SettingsPanel({ children }: PropsWithChildren) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const drawer = useRef<DrawerLayoutMethods>(null);
  const [shown, setShown] = useState(false);
  const [page, setPage] = useState<Page>();
  const panel = useMemo(
    () => ({
      open: () => drawer.current?.openDrawer(),
      close: () => drawer.current?.closeDrawer(),
    }),
    []
  );

  useReminderTap(panel.close);
  useAlarmTap(panel.close);

  useEffect(() => {
    if (!shown) return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (page) setPage(pageBefore(page));
      else panel.close();
      return true;
    });
    return () => listener.remove();
  }, [shown, page, panel]);

  function moved(state: DrawerState, willShow: boolean) {
    const showing = state !== DrawerState.IDLE || willShow;
    setShown(showing);
    // It opens on the list of pages again
    if (!showing) setPage(undefined);
  }

  return (
    <Context value={panel}>
      <DrawerLayout
        ref={drawer}
        drawerPosition={DrawerPosition.RIGHT}
        drawerWidth={Math.min(width * PANEL_PART, PANEL_MAX_WIDTH)}
        drawerBackgroundColor={colors.card}
        edgeWidth={width * PANEL_SWIPE_PART}
        minSwipeDistance={PANEL_SWIPE_DISTANCE}
        onDrawerStateChanged={moved}
        renderNavigationView={() => (
          // It waits beside the screen, where a screen reader would still find it
          <View
            accessibilityElementsHidden={!shown}
            importantForAccessibility={shown ? "auto" : "no-hide-descendants"}
            style={styles.panel}
          >
            <Settings page={page} onPage={setPage} onClose={panel.close} />
          </View>
        )}
      >
        {children}
      </DrawerLayout>
    </Context>
  );
}

const styles = StyleSheet.create({ panel: { flex: 1 } });
