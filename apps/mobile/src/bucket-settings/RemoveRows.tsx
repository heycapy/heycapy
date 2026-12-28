import { useState } from "react";
import { Alert, Pressable } from "react-native";
import { Text } from "@/components/Text";
import { ROW } from "@/settings/row";
import { Rows } from "@/settings/Rows";
import { NOT_REMOVED } from "./constants";
import { removalNote, REMOVALS, type Removal } from "./removal";

type RemoveRowsProps = {
  name: string;
  owned: boolean;
  shared: boolean;
  // Answers with what was wrong, if anything
  onRemove: (how: Removal) => Promise<string | undefined>;
};

export function RemoveRows({ name, owned, shared, onRemove }: RemoveRowsProps) {
  const [busy, setBusy] = useState<Removal>();
  const offered: Removal[] = owned ? ["archive", "delete"] : ["leave"];

  async function remove(how: Removal) {
    setBusy(how);
    const problem = await onRemove(how);
    if (!problem) return;
    setBusy(undefined);
    Alert.alert(NOT_REMOVED, problem);
  }

  function ask(how: Removal) {
    const { ask: question, button } = REMOVALS[how];
    Alert.alert(question(name), removalNote(how, shared), [
      { text: "Cancel", style: "cancel" },
      { text: button, style: "destructive", onPress: () => void remove(how) },
    ]);
  }

  return (
    <Rows>
      {offered.map((how) => (
        <Pressable
          key={how}
          accessibilityRole="button"
          accessibilityState={{ busy: busy === how, disabled: busy !== undefined }}
          disabled={busy !== undefined}
          onPress={() => ask(how)}
          style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
        >
          <Text color="destructive">{REMOVALS[how][busy === how ? "busy" : "label"]}</Text>
        </Pressable>
      ))}
    </Rows>
  );
}
