import { useState } from "react";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { SERVER } from "@/server/current";
import { sendCode } from "./api";
import { FormStep } from "./FormStep";

type EmailStepProps = {
  email: string;
  onEmail: (email: string) => void;
  onSent: (devCode: string | undefined) => void;
};

export function EmailStep({ email, onEmail, onSent }: EmailStepProps) {
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function submit() {
    if (sending || email.trim() === "") return;
    setError("");
    setSending(true);
    const result = await sendCode(SERVER, email.trim());
    setSending(false);
    if (result.ok) onSent(result.value.devCode);
    else setError(result.error);
  }

  return (
    <FormStep title="Sign in" hint="Enter your email and we'll send you a code." error={error}>
      <TextField
        label="Email"
        value={email}
        onChangeText={onEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus
        returnKeyType="send"
        submitBehavior="submit"
        onSubmitEditing={() => void submit()}
      />
      <Button
        label="Send code"
        onPress={() => void submit()}
        loading={sending}
        disabled={email.trim() === ""}
      />
    </FormStep>
  );
}
