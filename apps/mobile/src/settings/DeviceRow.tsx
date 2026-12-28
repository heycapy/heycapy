import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { usedText, type Device } from "./account";
import { NOT_SIGNED_OUT } from "./constants";
import { ROW } from "./row";

type DeviceRowProps = {
  device: Device;
  // Answers with what was wrong, if anything
  onSignOut: (id: number) => Promise<string | undefined>;
};

export function DeviceRow({ device, onSignOut }: DeviceRowProps) {
  const [leaving, setLeaving] = useState(false);

  async function signOut() {
    setLeaving(true);
    const problem = await onSignOut(device.id);
    setLeaving(false);
    if (problem) Alert.alert(NOT_SIGNED_OUT, problem);
  }

  function ask() {
    Alert.alert(`Sign out ${device.name}?`, "It has to sign in again to use your account.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: () => void signOut() },
    ]);
  }

  return (
    <View style={ROW.row}>
      <View accessible style={styles.text}>
        <Text numberOfLines={1}>{device.name}</Text>
        <Text size="small" color="mutedForeground">
          {usedText(device, new Date())}
        </Text>
      </View>
      {!device.current && (
        <TextButton
          label="sign out"
          spoken={`sign out ${device.name}`}
          tone="danger"
          disabled={leaving}
          onPress={ask}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ text: { flex: 1, gap: 2, paddingVertical: 10 } });
