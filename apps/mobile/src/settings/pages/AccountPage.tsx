import { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { useSession } from "@/auth/SessionProvider";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { UNSENT_WARNING } from "@/sync/constants";
import { useSync } from "@/sync/SyncProvider";
import { DeviceRow } from "../DeviceRow";
import { Rows } from "../Rows";
import { ROW } from "../row";
import { useAccount } from "../useAccount";
import { UsernameRow } from "../UsernameRow";

export function AccountPage() {
  const { session } = useSession();
  const { signOut, countUnsent } = useSync();
  const { account, error, retry, rename, signOutDevice } = useAccount();
  const [leaving, setLeaving] = useState(false);

  function leave() {
    if (leaving) return;
    setLeaving(true);
    void signOut().finally(() => setLeaving(false));
  }

  async function askToLeave() {
    const unsent = await countUnsent();
    if (unsent === 0) return leave();
    Alert.alert(UNSENT_WARNING.title, UNSENT_WARNING.message(unsent), [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: leave },
    ]);
  }

  return (
    <>
      <Rows>
        <View accessible style={ROW.row}>
          <Text>email</Text>
          <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
            {session?.user.email}
          </Text>
        </View>
        {account && (
          <UsernameRow
            username={account.username ?? ""}
            changes={account.changes}
            onRename={rename}
          />
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: leaving }}
          disabled={leaving}
          onPress={() => void askToLeave()}
          style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
        >
          <Text color="destructive">{leaving ? "signing out" : "sign out"}</Text>
        </Pressable>
      </Rows>
      {account && (
        <View style={styles.devices}>
          <Text accessibilityRole="header" size="small" color="mutedForeground">
            signed-in devices
          </Text>
          <Rows>
            {account.devices.map((device) => (
              <DeviceRow key={device.id} device={device} onSignOut={signOutDevice} />
            ))}
          </Rows>
        </View>
      )}
      {error && (
        <View style={styles.problem}>
          <Text size="small" color="mutedForeground" style={ROW.label}>
            {error}
          </Text>
          <TextButton label="try again" onPress={retry} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  devices: { gap: 4 },
  problem: { flexDirection: "row", alignItems: "center", gap: 12 },
});
