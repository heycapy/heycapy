import { useEffect } from "react";
import { Alert, Linking, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { SPACE } from "@/theme/constants";
import { CHANGELOG_URL, RELEASES } from "../releases";
import { sawNews } from "../whats-new";

function openChangelog() {
  Linking.openURL(CHANGELOG_URL).catch((problem: unknown) =>
    Alert.alert("github didn't open", String(problem))
  );
}

export function WhatsNewPage() {
  useEffect(sawNews, []);
  return (
    <>
      {RELEASES.map(({ version, notes }) => (
        <View key={version} style={styles.release}>
          <Text accessibilityRole="header" size="small" color="mutedForeground">
            {version}
          </Text>
          {notes.map(({ title, text }) => (
            <View key={title} style={styles.note}>
              <Text strong>{title}</Text>
              <Text color="mutedForeground">{text}</Text>
            </View>
          ))}
        </View>
      ))}
      <View style={styles.all}>
        <Text size="small" color="mutedForeground">
          the web app&apos;s changes, with every detail
        </Text>
        <TextButton label="see all on github" tone="quiet" onPress={openChangelog} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  release: { gap: SPACE.medium },
  note: { gap: 4 },
  all: { alignItems: "flex-start" },
});
