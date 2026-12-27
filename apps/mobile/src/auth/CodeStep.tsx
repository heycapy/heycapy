import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { OTP_LENGTH } from "@heycapy/core/auth/constants";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { SERVER } from "@/server/current";
import { COLORS, FONT_SIZE } from "@/theme/constants";
import { sendCode } from "./api";
import { RESEND_WAIT_SECONDS } from "./constants";
import { FormStep } from "./FormStep";
import { useSession } from "./SessionProvider";
import { useCountdown } from "./useCountdown";

type CodeStepProps = {
  email: string;
  devCode: string | undefined;
  onDevCode: (devCode: string | undefined) => void;
  onBack: () => void;
};

export function CodeStep({ email, devCode, onDevCode, onBack }: CodeStepProps) {
  const { signIn } = useSession();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const resend = useCountdown(RESEND_WAIT_SECONDS);

  async function submit() {
    setError("");
    setBusy(true);
    const result = await signIn(email, code);
    // Signed in: the navigator is already leaving this screen
    if (result.ok) return;
    setBusy(false);
    setError(result.error);
  }

  async function sendAgain() {
    setError("");
    setCode("");
    setBusy(true);
    const result = await sendCode(SERVER, email);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onDevCode(result.value.devCode);
    resend.restart();
  }

  return (
    <FormStep
      title="Check your email"
      hint={`We sent a ${OTP_LENGTH}-digit code to ${email}.`}
      error={error}
    >
      <TextField
        label="Code"
        value={code}
        onChangeText={(text) => setCode(text.replace(/\D/g, "").slice(0, OTP_LENGTH))}
        placeholder={"0".repeat(OTP_LENGTH)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoFocus
        editable={!busy}
        style={styles.code}
      />
      {devCode && <Text style={styles.devCode}>dev code: {devCode}</Text>}
      <Button
        label="Sign in"
        onPress={() => void submit()}
        loading={busy}
        disabled={code.length !== OTP_LENGTH}
      />
      <Button
        variant="plain"
        label={resend.left > 0 ? `Resend in ${resend.left}s` : "Resend code"}
        onPress={() => void sendAgain()}
        disabled={busy || resend.left > 0}
      />
      <Button variant="plain" label="Use a different email" onPress={onBack} disabled={busy} />
    </FormStep>
  );
}

const styles = StyleSheet.create({
  code: { textAlign: "center", letterSpacing: 8, fontVariant: ["tabular-nums"] },
  devCode: { color: COLORS.mutedForeground, fontSize: FONT_SIZE.small, textAlign: "center" },
});
