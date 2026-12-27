import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSession } from "@/auth/SessionProvider";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { LookPicker } from "@/looks/LookPicker";
import { MAX_FORM_WIDTH, SPACE } from "@/theme/constants";

export default function Home() {
  const { session, signOut } = useSession();
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.centered}>Signed in as {session?.user.email}</Text>
        <LookPicker />
        <TextButton label="sign out" onPress={() => void signOut()} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center", padding: SPACE.medium },
  content: { width: "100%", maxWidth: MAX_FORM_WIDTH, alignItems: "center", gap: SPACE.large },
  centered: { textAlign: "center" },
});
