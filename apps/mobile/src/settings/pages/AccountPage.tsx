import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { useSession } from "@/auth/SessionProvider";
import { Group } from "@/components/Group";
import { Text } from "@/components/Text";
import { UNSENT_WARNING } from "@/sync/constants";
import { useSync } from "@/sync/SyncProvider";
import { ROW } from "../row";

export function AccountPage() {
  const { session } = useSession();
  const { signOut, countUnsent } = useSync();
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
      <Group>
        <View accessible style={ROW.row}>
          <Text>email</Text>
          <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
            {session?.user.email}
          </Text>
        </View>
      </Group>
      <Group>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: leaving }}
          disabled={leaving}
          onPress={() => void askToLeave()}
          style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
        >
          <Text color="destructive">{leaving ? "signing out" : "sign out"}</Text>
        </Pressable>
      </Group>
    </>
  );
}
