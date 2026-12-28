import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import type { Account } from "./account";
import { USERNAME_MAX_LENGTH } from "./constants";
import { ROW } from "./row";

type UsernameRowProps = {
  username: string;
  changes: Account["changes"];
  // Answers with what was wrong, if anything
  onRename: (username: string) => Promise<string | undefined>;
};

export function UsernameRow({ username, changes, onRename }: UsernameRowProps) {
  // undefined while it is only shown
  const [draft, setDraft] = useState<string>();
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const name = draft?.trim() ?? "";

  function close() {
    setDraft(undefined);
    setError(undefined);
  }

  async function save() {
    if (saving || name === "") return;
    if (name === username) return close();
    setSaving(true);
    const problem = await onRename(name);
    setSaving(false);
    if (problem) setError(problem);
    else close();
  }

  if (draft === undefined) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`username, ${username}`}
        accessibilityHint="opens it to edit"
        onPress={() => setDraft(username)}
        style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
      >
        <Text>username</Text>
        <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
          {username}
        </Text>
        <View style={ROW.arrow}>
          <Icon name="right" color="mutedForeground" size={16} />
        </View>
      </Pressable>
    );
  }

  return (
    <View style={styles.edit}>
      <TextField
        label="username"
        value={draft}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        spellCheck={false}
        maxLength={USERNAME_MAX_LENGTH}
        editable={changes.allowed && !saving}
        returnKeyType="done"
        submitBehavior="submit"
        onChangeText={(text) => {
          setDraft(text.toLowerCase());
          setError(undefined);
        }}
        onSubmitEditing={() => void save()}
      />
      <Text
        size="small"
        color={error ? "destructive" : "mutedForeground"}
        accessibilityLiveRegion="polite"
      >
        {error ?? changes.note}
      </Text>
      <View style={styles.buttons}>
        <TextButton label="cancel" tone="quiet" disabled={saving} onPress={close} />
        {changes.allowed && (
          <TextButton
            label={saving ? "saving" : "save"}
            disabled={saving || name === ""}
            onPress={() => void save()}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  edit: { gap: 8, paddingVertical: 12 },
  buttons: { flexDirection: "row", justifyContent: "flex-end", gap: 12 },
});
