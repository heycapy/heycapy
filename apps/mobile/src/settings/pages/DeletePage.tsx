import { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { OTP_LENGTH } from "@heycapy/core/auth/constants";
import { useSession } from "@/auth/SessionProvider";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import { useLoadedAccount } from "../AccountProvider";
import { BEFORE_DELETING, COPY_FIRST, DELETE_WARNING } from "../constants";
import { DownloadData } from "../DownloadData";
import { OpenRow } from "../OpenRow";
import { Rows } from "../Rows";
import type { PageProps } from "../Settings";

export function DeletePage({ onClose }: PageProps) {
  const router = useRouter();
  const { session } = useSession();
  const { signOut } = useSync();
  const { api, account } = useLoadedAccount();
  // Set once a code is on its way
  const [sent, setSent] = useState<{ devCode?: string }>();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const shared = account?.sharedBuckets ?? [];

  async function sendCode() {
    setError(undefined);
    setBusy(true);
    const result = await api.sendDeletionCode();
    setBusy(false);
    if (result.ok) setSent(result.value);
    else setError(result.error);
  }

  async function deleteForever() {
    setError(undefined);
    setBusy(true);
    const result = await api.deleteForever(code);
    // Nothing is left to be signed in to, which also takes this page away
    if (result.ok) return void signOut();
    setBusy(false);
    setError(result.error);
  }

  function openBucket(id: number) {
    // Closed, so that this page asks again what is still in the way
    onClose();
    router.push({ pathname: "/bucket", params: { bucket: String(id) } });
  }

  if (shared.length > 0) {
    return (
      <View style={styles.page}>
        <Text>
          you still own <Text strong>{shared.map(({ name }) => name).join(", ")}</Text>, shared with
          other people.
        </Text>
        <Text color="mutedForeground">{BEFORE_DELETING}</Text>
        <Rows>
          {shared.map(({ id, name }) => (
            <OpenRow key={id} label={`open ${name}`} onPress={() => openBucket(id)} />
          ))}
        </Rows>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      {sent ? (
        <>
          <Text>
            enter the {OTP_LENGTH}-digit code we sent to {session?.user.email}
          </Text>
          <TextField
            label="code"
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
          {sent.devCode && (
            <Text size="small" color="mutedForeground">
              dev code: {sent.devCode}
            </Text>
          )}
        </>
      ) : (
        <>
          <Text>{DELETE_WARNING}</Text>
          {Platform.OS === "ios" ? (
            <DownloadData />
          ) : (
            <Text color="mutedForeground">{COPY_FIRST}</Text>
          )}
        </>
      )}
      {error && (
        <Text size="small" color="destructive" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <View style={styles.button}>
        {sent ? (
          <TextButton
            label={busy ? "deleting" : "delete forever"}
            tone="danger"
            disabled={busy || code.length !== OTP_LENGTH}
            onPress={() => void deleteForever()}
          />
        ) : (
          <TextButton
            label={busy ? "sending" : "email me a code"}
            tone="danger"
            disabled={busy || !account}
            onPress={() => void sendCode()}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: SPACE.medium },
  code: { textAlign: "center", letterSpacing: 8, fontVariant: ["tabular-nums"] },
  button: { alignItems: "flex-start" },
});
