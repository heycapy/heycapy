import { useState } from "react";
import { useRouter } from "expo-router";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSession } from "@/auth/SessionProvider";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { LookPicker } from "@/looks/LookPicker";
import { ReminderSetting } from "@/reminders/ReminderSetting";
import { UNSENT_WARNING } from "@/sync/constants";
import { useSync } from "@/sync/SyncProvider";
import { MAX_FORM_WIDTH, SPACE } from "@/theme/constants";

export default function Settings() {
  const router = useRouter();
  const { session } = useSession();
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
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text accessibilityRole="header" strong>
          settings
        </Text>
        <TextButton label="done" onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <LookPicker />
        <ReminderSetting />
        <Text size="small" color="mutedForeground">
          signed in as {session?.user.email}
        </Text>
        <TextButton
          label={leaving ? "signing out" : "sign out"}
          onPress={() => void askToLeave()}
        />
      </ScrollView>
    </SafeAreaView>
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
