import { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CodeStep } from "@/auth/CodeStep";
import { EmailStep } from "@/auth/EmailStep";
import { COLORS, FONT_SIZE, MAX_FORM_WIDTH, SPACE } from "@/theme/constants";
import capy from "../../assets/capy.png";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [devCode, setDevCode] = useState<string>();

  return (
    <SafeAreaView style={styles.fill}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Image source={capy} style={styles.capy} alt="capy" />
            <Text style={styles.name}>heycapy</Text>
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
  capy: { width: 96, height: 96 },
  name: { color: COLORS.foreground, fontSize: FONT_SIZE.title, fontWeight: "600" },
  form: { width: "100%", maxWidth: MAX_FORM_WIDTH },
});
