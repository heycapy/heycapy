import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useLoadedAccount } from "./AccountProvider";
import { shareData } from "./data-file";

export function DownloadData() {
  const { api } = useLoadedAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function download() {
    setBusy(true);
    setError(undefined);
    const result = await api.download();
    if (result.ok) {
      await shareData(result.value, new Date()).catch((problem: unknown) =>
        setError(String(problem))
      );
    } else setError(result.error);
    setBusy(false);
  }

  return (
    <View style={styles.download}>
      <TextButton
        label={busy ? "getting your data" : "download my data"}
        disabled={busy}
        onPress={() => void download()}
      />
      <Text size="small" color="mutedForeground">
        one file with your buckets, items, settings and chats. you pick where to save or send it.
        passwords and keys are not in it.
      </Text>
      {error && (
        <Text size="small" color="destructive" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ download: { alignItems: "flex-start", gap: 4 } });
