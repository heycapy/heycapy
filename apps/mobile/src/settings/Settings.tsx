import { Fragment, type ComponentType } from "react";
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
import { isAccountPage, isChannelPage, pageBefore } from "./pages-order";
import { AccountPage } from "./pages/AccountPage";
import { AdvancedPage } from "./pages/AdvancedPage";
import { AppPage } from "./pages/AppPage";
import { AppsPage } from "./pages/AppsPage";
import { BarPage } from "./pages/BarPage";
import { CapyPage } from "./pages/CapyPage";
import { DeletePage } from "./pages/DeletePage";
import { EmailPage } from "./pages/EmailPage";
import { GeneralPage } from "./pages/GeneralPage";
import { LookPage } from "./pages/LookPage";
import { NtfyPage } from "./pages/NtfyPage";
import { PicturePage } from "./pages/PicturePage";
import { TelegramPage } from "./pages/TelegramPage";
import { TimezonePage } from "./pages/TimezonePage";
import { ChannelsProvider } from "./reminder-channels/ChannelsProvider";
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
  advanced: AdvancedPage,
  picture: PicturePage,
  timezone: TimezonePage,
  "delete account": DeletePage,
  telegram: TelegramPage,
  ntfy: NtfyPage,
  email: EmailPage,
  "other apps": AppsPage,
  app: AppPage,
};

const ICONS: Record<(typeof PAGES)[number], IconName> = {
  general: "sliders",
  look: "brush",
  "bottom bar": "bar",
  reminders: "bell",
  capy: "chat",
  account: "user",
  advanced: "more",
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
  const ofChannels = page === "advanced" || (page && isChannelPage(page));
  const Provider = ofAccount ? AccountProvider : ofChannels ? ChannelsProvider : Fragment;

  // The picture has its own, with a button next to it, and an app starts with its name
  const title = page !== "picture" && page !== "app" && (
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
      <Provider>{content}</Provider>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  whole: { flex: 1, gap: SPACE.small, paddingTop: SPACE.medium },
  title: { paddingHorizontal: SPACE.medium },
  content: { gap: SPACE.medium, padding: SPACE.medium },
});
