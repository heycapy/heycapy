import { StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SYNC_PROTOCOL_VERSION } from "@heycapy/core/sync/constants";

export default function Home() {
  return (
    <SafeAreaView style={styles.screen}>
      <Text>heycapy</Text>
      <Text>sync protocol {SYNC_PROTOCOL_VERSION}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center" },
});
