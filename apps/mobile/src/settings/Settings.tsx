import type { ComponentType } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { IconName } from "@/components/icons";
import { Text } from "@/components/Text";
import { useLook, useLookParts } from "@/looks/LookProvider";
import { useReminders } from "@/reminders/RemindersProvider";
import { SPACE } from "@/theme/constants";
import { PAGES, type Page } from "./constants";
import { PageBar } from "./PageBar";
import { PageRow } from "./PageRow";
import { AccountPage } from "./pages/AccountPage";
import { BarPage } from "./pages/BarPage";
import { CapyPage } from "./pages/CapyPage";
import { GeneralPage } from "./pages/GeneralPage";
import { LookPage } from "./pages/LookPage";
import { Rows } from "./Rows";
import { RemindersPage } from "./pages/RemindersPage";

const CONTENT: Record<Page, ComponentType> = {
  general: GeneralPage,
  look: LookPage,
  "bottom bar": BarPage,
  reminders: RemindersPage,
  capy: CapyPage,
  account: AccountPage,
};

const ICONS: Record<Page, IconName> = {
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

  return (
    <View style={[styles.screen, { paddingTop: top, paddingRight: right }]}>
      <PageBar from={page && "tweaks"} onBack={() => onPage(undefined)} onClose={onClose} />
      <ScrollView
        key={page}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingBottom: bottom + SPACE.large }]}
      >
        <Text accessibilityRole="header" style={heading}>
          {page ?? "tweaks"}
        </Text>
        {Content ? (
          <Content />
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: SPACE.medium, padding: SPACE.medium },
});
