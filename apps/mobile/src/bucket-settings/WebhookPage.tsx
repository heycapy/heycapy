import { useState } from "react";
import { Alert, Share, StyleSheet, View } from "react-native";
import { z } from "zod";
import { Loading } from "@/components/Loading";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { FormRow } from "@/item-form/FormRow";
import { SERVER } from "@/server/current";
import { useServerCall, type ServerCall } from "@/server/useServerCall";
import { LoadProblem } from "@/settings/LoadProblem";
import { Rows } from "@/settings/Rows";
import { SwitchRow } from "@/settings/SwitchRow";
import { NOT_SAVED } from "@/settings/constants";
import { ARRIVAL_NOTE, KEY_MASK, KEY_NOTE, NEW_KEY, WEBHOOK_NOTE } from "./constants";
import { useLoaded } from "./useLoaded";

const Key = z.object({ key: z.string().nullable() });
type Key = z.infer<typeof Key>;

type WebhookPageProps = {
  bucketId: number;
  notifyOnArrival: boolean;
  onNotify: (on: boolean) => void;
};

const share = (message: string) => void Share.share({ message }).catch(() => undefined);

export function WebhookPage({ bucketId, notifyOnArrival, onNotify }: WebhookPageProps) {
  const path = `buckets/${bucketId}/webhook`;
  const address = `${SERVER}/api/webhook/${bucketId}`;
  const call = useServerCall();
  const [load] = useState<ServerCall<Key>>({ path, method: "GET", answer: Key });
  const { value, error, show, retry } = useLoaded(load);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const key = value?.key;

  async function makeKey() {
    setBusy(true);
    const result = await call({ path, method: "POST", answer: Key });
    setBusy(false);
    if (!result.ok) return Alert.alert(NOT_SAVED, result.error);
    show(result.value);
    setVisible(true);
  }

  const askForNewKey = () =>
    Alert.alert(NEW_KEY.title, NEW_KEY.message, [
      { text: "cancel", style: "cancel" },
      { text: "new key", style: "destructive", onPress: () => void makeKey() },
    ]);

  return (
    <>
      <Text color="mutedForeground">{WEBHOOK_NOTE}</Text>
      {!value && !error && <Loading />}
      {error && <LoadProblem error={error} onRetry={retry} />}
      {value && !key && (
        <View style={styles.buttons}>
          <TextButton label="turn it on" disabled={busy} onPress={() => void makeKey()} />
        </View>
      )}
      {key && (
        <>
          <FormRow label="address">
            <Text selectable>{address}</Text>
            <View style={styles.buttons}>
              <TextButton label="share address" onPress={() => share(address)} />
            </View>
          </FormRow>
          <FormRow label="key">
            <Text selectable={visible} accessibilityLabel={visible ? key : "hidden key"}>
              {visible ? key : KEY_MASK}
            </Text>
            <Text size="small" color="mutedForeground">
              {KEY_NOTE}
            </Text>
            <View style={styles.buttons}>
              <TextButton label="share key" onPress={() => share(key)} />
              <TextButton
                label={visible ? "hide" : "show"}
                spoken={visible ? "hide key" : "show key"}
                tone="quiet"
                onPress={() => setVisible((now) => !now)}
              />
              <TextButton label="new key" tone="quiet" disabled={busy} onPress={askForNewKey} />
            </View>
          </FormRow>
          <View>
            <Rows>
              <SwitchRow
                label="tell me when one arrives"
                on={notifyOnArrival}
                onChange={onNotify}
              />
            </Rows>
            <Text size="small" color="mutedForeground">
              {ARRIVAL_NOTE}
            </Text>
          </View>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
});
