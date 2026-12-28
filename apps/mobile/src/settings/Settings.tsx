import type { ComponentType } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Group } from "@/components/Group";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useLook, useLookParts } from "@/looks/LookProvider";
import { useReminders } from "@/reminders/RemindersProvider";
import { CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { PAGES, type Page } from "./constants";
import { PageRow } from "./PageRow";
import { AccountPage } from "./pages/AccountPage";
import { GeneralPage } from "./pages/GeneralPage";
import { LookPage } from "./pages/LookPage";
import { RemindersPage } from "./pages/RemindersPage";

const CONTENT: Record<Page, ComponentType> = {
  general: GeneralPage,
  look: LookPage,
  reminders: RemindersPage,
  account: AccountPage,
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
      <View style={styles.bar}>
        {page && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="back to tweaks"
            onPress={() => onPage(undefined)}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <Icon name="left" color="primarySoftForeground" />
            <Text color="primarySoftForeground">tweaks</Text>
          </Pressable>
        )}
        <View style={styles.done}>
          <TextButton label="done" onPress={onClose} />
        </View>
      </View>
      <ScrollView
        key={page}
        contentContainerStyle={[styles.content, { paddingBottom: bottom + SPACE.large }]}
      >
        <Text accessibilityRole="header" style={[heading, styles.title]}>
          {page ?? "tweaks"}
        </Text>
        {Content ? (
          <Content />
        ) : (
          <Group>
            {PAGES.map((each) => (
              <PageRow key={each} label={each} value={values[each]} onPress={() => onPage(each)} />
            ))}
          </Group>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: {
    minHeight: CONTROL_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACE.medium,
  },
  back: { minHeight: CONTROL_HEIGHT, flexDirection: "row", alignItems: "center", gap: 4 },
  done: { marginLeft: "auto" },
  pressed: { opacity: 0.6 },
  content: { gap: SPACE.medium, padding: SPACE.medium },
  title: { paddingHorizontal: 4 },
});
