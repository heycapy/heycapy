import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CodeStep } from "@/auth/CodeStep";
import { EmailStep } from "@/auth/EmailStep";
import { Capy } from "@/components/Capy";
import { Text } from "@/components/Text";
import { LOOK } from "@/looks/constants";
import { PinnedLook } from "@/looks/LookProvider";
import { MAX_FORM_WIDTH, SPACE } from "@/theme/constants";
import { FONT } from "@/theme/fonts";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [devCode, setDevCode] = useState<string>();

  return (
    // Like the web app, whose login page has this look for everyone
    <PinnedLook look={LOOK.original}>
      <SafeAreaView style={styles.fill}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.brand}>
              <Capy size={96} />
              <Text size="title" style={FONT.pixel}>
                heycapy
              </Text>
            </View>
            <View style={styles.form}>
              {sent ? (
                <CodeStep
                  email={email.trim()}
                  devCode={devCode}
                  onDevCode={setDevCode}
                  onBack={() => setSent(false)}
                />
              ) : (
                <EmailStep
                  email={email}
                  onEmail={setEmail}
                  onSent={(code) => {
                    setDevCode(code);
                    setSent(true);
                  }}
                />
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </PinnedLook>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: SPACE.large,
    padding: SPACE.medium,
  },
  brand: { alignItems: "center", gap: SPACE.small },
  form: { width: "100%", maxWidth: MAX_FORM_WIDTH },
});
