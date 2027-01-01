import { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { IconName } from "@/components/icons";
import { useLook } from "@/looks/LookProvider";
import { useReminders } from "@/reminders/RemindersProvider";
import { SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { AccountRow } from "./AccountRow";
import { PAGE_GROUPS, type ListedPage, type Page } from "./constants";
import { PageRow } from "./PageRow";
import { SignOutRow } from "./SignOutRow";
import { hasNews } from "./whats-new";

const ICONS: Record<ListedPage, IconName> = {
  look: "brush",
  "bottom bar": "bar",
  general: "sliders",
  reminders: "bell",
  capy: "chat",
  "what's new": "megaphone",
  feedback: "mail",
};

export function PageList({ onPage }: { onPage: (page: Page) => void }) {
  const styles = useStyles();
  const { look } = useLook();
  const { choice } = useReminders();
  // Read again each time the list comes back from a page
  const [news] = useState(hasNews);
  const values: Partial<Record<ListedPage, string>> = {
    look,
    reminders: choice === "on" ? "on" : "off",
  };
  return (
    <View>
      <AccountRow onPress={() => onPage("account")} />
      {PAGE_GROUPS.map((pages) => (
        <View key={pages[0]} style={styles.group}>
          {pages.map((page) => (
            <PageRow
              key={page}
              icon={ICONS[page]}
              label={page}
              value={values[page]}
              marked={page === "what's new" && news}
              onPress={() => onPage(page)}
            />
          ))}
        </View>
      ))}
      <View style={styles.group}>
        <SignOutRow />
      </View>
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    group: {
      marginTop: SPACE.small,
      paddingTop: SPACE.small,
      borderTopWidth: 1,
      borderTopColor: colors.muted,
    },
  })
);
