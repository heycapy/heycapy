import { Fragment, type ComponentType } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FormScroll } from "@/components/FormScroll";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { SPACE } from "@/theme/constants";
import { AccountProvider } from "./AccountProvider";
import { CHANNELS_PAGE, type Page } from "./constants";
import { LegalLinks } from "./LegalLinks";
import { PageBar } from "./PageBar";
import { PageList } from "./PageList";
import { isAccountPage, isChannelPage, pageBefore } from "./pages-order";
import { AccountPage } from "./pages/AccountPage";
import { AppPage } from "./pages/AppPage";
import { AppsPage } from "./pages/AppsPage";
import { BarPage } from "./pages/BarPage";
import { CapyPage } from "./pages/CapyPage";
import { ChannelsPage } from "./pages/ChannelsPage";
import { DeletePage } from "./pages/DeletePage";
import { EmailPage } from "./pages/EmailPage";
import { FeedbackPage } from "./pages/FeedbackPage";
import { GeneralPage } from "./pages/GeneralPage";
import { LookPage } from "./pages/LookPage";
import { NtfyPage } from "./pages/NtfyPage";
import { PicturePage } from "./pages/PicturePage";
import { TelegramPage } from "./pages/TelegramPage";
import { TimezonePage } from "./pages/TimezonePage";
import { WhatsNewPage } from "./pages/WhatsNewPage";
import { ChannelsProvider } from "./reminder-channels/ChannelsProvider";
import { RemindersPage } from "./pages/RemindersPage";

export type PageProps = { onPage: (page: Page | undefined) => void; onClose: () => void };

const CONTENT: Record<Page, ComponentType<PageProps>> = {
  general: GeneralPage,
  look: LookPage,
  "bottom bar": BarPage,
  reminders: RemindersPage,
  capy: CapyPage,
  account: AccountPage,
  [CHANNELS_PAGE]: ChannelsPage,
  "what's new": WhatsNewPage,
  feedback: FeedbackPage,
  picture: PicturePage,
  timezone: TimezonePage,
  "delete account": DeletePage,
  telegram: TelegramPage,
  ntfy: NtfyPage,
  email: EmailPage,
  "other apps": AppsPage,
  app: AppPage,
};

type SettingsProps = {
  // undefined for the list of pages
  page: Page | undefined;
  onPage: (page: Page | undefined) => void;
  onClose: () => void;
};

export function Settings({ page, onPage, onClose }: SettingsProps) {
  const { top, left, bottom } = useSafeAreaInsets();
  const { heading } = useLookParts();
  const Content = page && CONTENT[page];

  const before = page && pageBefore(page);
  const ofAccount = page === "account" || (page && isAccountPage(page));
  const ofChannels = page === CHANNELS_PAGE || (page && isChannelPage(page));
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
      <FormScroll
        key={page}
        contentContainerStyle={[styles.content, { paddingBottom: bottom + SPACE.large }]}
      >
        {title}
        {Content ? (
          <Content onPage={onPage} onClose={onClose} />
        ) : (
          <>
            <PageList onPage={onPage} />
            <LegalLinks />
          </>
        )}
      </FormScroll>
    );

  return (
    <View style={[styles.screen, { paddingTop: top, paddingLeft: left }]}>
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
