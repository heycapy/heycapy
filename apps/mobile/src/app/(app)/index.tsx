import { StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSession } from "@/auth/SessionProvider";
import { Button } from "@/components/Button";
import { COLORS, FONT_SIZE, SPACE } from "@/theme/constants";

export default function Home() {
  const { session, signOut } = useSession();
  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.text}>Signed in as {session?.user.email}</Text>
      <Button variant="plain" label="Sign out" onPress={() => void signOut()} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: SPACE.medium,
    padding: SPACE.medium,
  },
  text: { color: COLORS.foreground, fontSize: FONT_SIZE.body, textAlign: "center" },
});
