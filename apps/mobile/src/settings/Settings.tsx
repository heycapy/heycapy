import type { ComponentType } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { IconName } from "@/components/icons";
import { Text } from "@/components/Text";
import { useLook, useLookParts } from "@/looks/LookProvider";
import { useReminders } from "@/reminders/RemindersProvider";
import { SPACE } from "@/theme/constants";
import { AccountProvider } from "./AccountProvider";
import { PAGES, type Page } from "./constants";
import { PageBar } from "./PageBar";
import { PageRow } from "./PageRow";
import { isAccountPage, pageBefore } from "./pages-order";
import { AccountPage } from "./pages/AccountPage";
import { BarPage } from "./pages/BarPage";
import { CapyPage } from "./pages/CapyPage";
import { DeletePage } from "./pages/DeletePage";
import { GeneralPage } from "./pages/GeneralPage";
import { LookPage } from "./pages/LookPage";
import { PicturePage } from "./pages/PicturePage";
import { TimezonePage } from "./pages/TimezonePage";
import { Rows } from "./Rows";
import { RemindersPage } from "./pages/RemindersPage";

export type PageProps = { onPage: (page: Page | undefined) => void; onClose: () => void };

const CONTENT: Record<Page, ComponentType<PageProps>> = {
  general: GeneralPage,
  look: LookPage,
  "bottom bar": BarPage,
  reminders: RemindersPage,
  capy: CapyPage,
  account: AccountPage,
  picture: PicturePage,
  timezone: TimezonePage,
  "delete account": DeletePage,
};

const ICONS: Record<(typeof PAGES)[number], IconName> = {
  general: "sliders",
  look: "brush",
  "bottom bar": "bar",
  reminders: "bell",
  capy: "chat",
  account: "user",
};

type SettingsProps = {
  // undefined for the list of pages
  page: Page | undefined;
  onPage: (page: Page | undefined) => void;
  onClose: () => void;
};

export function Settings({ page, onPage, onClose }: SettingsProps) {
  const { top, right, bottom } = useSafeAreaInsets();
  const { heading } = useLookParts();
  const { look } = useLook();
  const { choice } = useReminders();
  const values: Partial<Record<Page, string>> = { look, reminders: choice === "on" ? "on" : "off" };
  const Content = page && CONTENT[page];

  const before = page && pageBefore(page);
  const ofAccount = page === "account" || (page && isAccountPage(page));

  // The picture has its own, with a button next to it
  const title = page !== "picture" && (
    <Text accessibilityRole="header" style={heading}>
      {page ?? "tweaks"}
    </Text>
  );
  const content =
    page === "timezone" && Content ? (
      // A long list, which scrolls by itself
      <View style={styles.whole}>
        <View style={styles.title}>{title}</View>
        <Content onPage={onPage} onClose={onClose} />
      </View>
    ) : (
      <ScrollView
        key={page}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingBottom: bottom + SPACE.large }]}
      >
        {title}
        {Content ? (
          <Content onPage={onPage} onClose={onClose} />
        ) : (
          <Rows>
            {PAGES.map((each) => (
              <PageRow
                key={each}
                icon={ICONS[each]}
                label={each}
                value={values[each]}
                onPress={() => onPage(each)}
              />
            ))}
          </Rows>
        )}
      </ScrollView>
    );

  return (
    <View style={[styles.screen, { paddingTop: top, paddingRight: right }]}>
      <PageBar
        from={page && (before ?? "tweaks")}
        onBack={() => onPage(before)}
        onClose={onClose}
      />
      {ofAccount ? <AccountProvider>{content}</AccountProvider> : content}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  whole: { flex: 1, gap: SPACE.small, paddingTop: SPACE.medium },
  title: { paddingHorizontal: SPACE.medium },
  content: { gap: SPACE.medium, padding: SPACE.medium },
});
