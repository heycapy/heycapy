import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { listBuckets } from "@heycapy/core/buckets/list";
import { parseItemsRules } from "@heycapy/core/rules/parse";
import { AddItemForm } from "@/add-item/AddItemForm";
import { BUCKET_GONE } from "@/add-item/constants";
import { peopleIn } from "@/add-item/people";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";

export default function Add() {
  const router = useRouter();
  const { bucket: id } = useLocalSearchParams<{ bucket: string }>();
  const { snapshot, userId } = useSync();
  const bucket = snapshot && listBuckets(snapshot.records, userId).find((b) => b.id === Number(id));
  const open = bucket && !parseItemsRules(bucket.itemsRules).readonly;

  return (
    <SafeAreaView style={styles.screen}>
      {open ? (
        <AddItemForm
          bucket={bucket}
          people={peopleIn(snapshot.records, bucket.id, userId)}
          onClose={() => router.back()}
        />
      ) : (
        snapshot && (
          <View style={styles.gone}>
            <Text color="mutedForeground">{BUCKET_GONE}</Text>
            <TextButton label="close" onPress={() => router.back()} />
          </View>
        )
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  gone: { gap: SPACE.medium, padding: SPACE.medium },
});
