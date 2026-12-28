import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import type { OldBucket } from "@heycapy/core/buckets/old";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { ROW } from "@/settings/row";
import { NOT_BROUGHT_BACK } from "./constants";
import { oldBucketText } from "./old";
import { useBringBack } from "./useBringBack";

export function OldBucketRow({ bucket }: { bucket: OldBucket }) {
  const bringBack = useBringBack();
  const [busy, setBusy] = useState(false);

  async function restore() {
    setBusy(true);
    const problem = await bringBack(bucket.id);
    setBusy(false);
    if (problem) Alert.alert(NOT_BROUGHT_BACK, problem);
  }

  return (
    <View style={ROW.row}>
      <View accessible style={styles.text}>
        <Text numberOfLines={1}>{bucket.name}</Text>
        <Text size="small" color="mutedForeground">
          {oldBucketText(bucket, new Date())}
        </Text>
      </View>
      <TextButton
        label="bring back"
        spoken={`bring back ${bucket.name}`}
        disabled={busy}
        onPress={() => void restore()}
      />
    </View>
  );
}

const styles = StyleSheet.create({ text: { flex: 1, gap: 2, paddingVertical: 10 } });
