import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSession } from "@/auth/SessionProvider";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { LookPicker } from "@/looks/LookPicker";
import { ReminderSetting } from "@/reminders/ReminderSetting";
import { UNSENT_WARNING } from "@/sync/constants";
import { useSync } from "@/sync/SyncProvider";
import { MAX_FORM_WIDTH, SPACE } from "@/theme/constants";

export function Settings({ onClose }: { onClose: () => void }) {
  const { session } = useSession();
  const { top, right, bottom } = useSafeAreaInsets();
  const { signOut, countUnsent } = useSync();
  const [leaving, setLeaving] = useState(false);

  function leave() {
    if (leaving) return;
    setLeaving(true);
    void signOut().finally(() => setLeaving(false));
  }

  async function askToLeave() {
    const unsent = await countUnsent();
    if (unsent === 0) return leave();
    Alert.alert(UNSENT_WARNING.title, UNSENT_WARNING.message(unsent), [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: leave },
    ]);
  }

  return (
    <View style={[styles.screen, { paddingTop: top, paddingRight: right }]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" strong>
          settings
        </Text>
        <TextButton label="done" onPress={onClose} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + SPACE.large }]}>
        <LookPicker />
        <ReminderSetting />
        <Text size="small" color="mutedForeground">
          signed in as {session?.user.email}
        </Text>
        <TextButton
          label={leaving ? "signing out" : "sign out"}
          tone="danger"
          onPress={() => void askToLeave()}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACE.medium,
  },
  content: {
    width: "100%",
    maxWidth: MAX_FORM_WIDTH,
    alignSelf: "center",
    alignItems: "center",
    gap: SPACE.large,
    padding: SPACE.medium,
  },
});
