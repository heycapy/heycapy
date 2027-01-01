import { useState } from "react";
import { Alert, Pressable } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { SIGN_OUT_QUESTION, UNSENT_WARNING } from "@/sync/constants";
import { useSync } from "@/sync/SyncProvider";
import { ROW } from "./row";

export function SignOutRow() {
  const { signOut, countUnsent } = useSync();
  const [leaving, setLeaving] = useState(false);

  function leave() {
    setLeaving(true);
    void signOut().finally(() => setLeaving(false));
  }

  async function ask() {
    const unsent = await countUnsent();
    const [title, message] =
      unsent > 0
        ? [UNSENT_WARNING.title, UNSENT_WARNING.message(unsent)]
        : [SIGN_OUT_QUESTION.title, SIGN_OUT_QUESTION.message];
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: leave },
    ]);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: leaving }}
      disabled={leaving}
      onPress={() => void ask()}
      style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
    >
      <Icon name="sign-out" color="destructive" />
      <Text color="destructive">{leaving ? "signing out" : "sign out"}</Text>
    </Pressable>
  );
}
