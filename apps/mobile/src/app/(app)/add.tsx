import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AddItemForm } from "@/item-form/AddItemForm";
import { BUCKET_GONE } from "@/item-form/constants";
import { GoneNotice } from "@/item-form/GoneNotice";
import { useOpenBucket } from "@/item-form/useOpenBucket";
import { useSync } from "@/sync/SyncProvider";

export default function Add() {
  const router = useRouter();
  const { snapshot } = useSync();
  const open = useOpenBucket();
  const close = () => router.back();

  return (
    <SafeAreaView style={styles.screen}>
      {open && <AddItemForm {...open} onClose={close} />}
      {!open && snapshot && <GoneNotice text={BUCKET_GONE} onClose={close} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
