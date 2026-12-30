import { useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSession } from "@/auth/SessionProvider";
import { Face } from "@/components/Face";
import { Loading } from "@/components/Loading";
import { Text } from "@/components/Text";
import { UNSENT_WARNING } from "@/sync/constants";
import { useSync } from "@/sync/SyncProvider";
import { useLoadedAccount } from "../AccountProvider";
import { NO_TIMEZONE, PICTURE_SIZE } from "../constants";
import { DownloadData } from "../DownloadData";
import { DeviceRow } from "../DeviceRow";
import { LoadProblem } from "../LoadProblem";
import { OpenRow } from "../OpenRow";
import { Rows } from "../Rows";
import type { PageProps } from "../Settings";
import { ROW } from "../row";
import { UsernameRow } from "../UsernameRow";

export function AccountPage({ onPage }: PageProps) {
  const { session } = useSession();
  const { signOut, countUnsent } = useSync();
  const { account, error, retry, rename, signOutDevice } = useLoadedAccount();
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
        {account && session && (
          <OpenRow
            label="picture"
            mark={<Face userId={session.user.id} avatar={account.avatar} size={PICTURE_SIZE} />}
            onPress={() => onPage("picture")}
          />
        )}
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
        {account && (
          <OpenRow
            label="timezone"
            value={account.timezone?.city ?? NO_TIMEZONE}
            onPress={() => onPage("timezone")}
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
      {account && Platform.OS === "ios" && <DownloadData />}
      {account && (
        <OpenRow label="delete account" danger onPress={() => onPage("delete account")} />
      )}
      {!account && !error && <Loading />}
      {error && <LoadProblem error={error} onRetry={retry} />}
    </>
  );
}

const styles = StyleSheet.create({
  devices: { gap: 4 },
});
