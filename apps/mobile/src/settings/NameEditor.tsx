import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";

type NameEditorProps = {
  label: string;
  value: string;
  maxLength: number;
  note?: string;
  locked?: boolean;
  // For names that are never in capitals and aren't words a phone knows
  handle?: boolean;
  // Answers with what was wrong, if anything
  onSave: (name: string) => Promise<string | undefined>;
  onClose: () => void;
};

export function NameEditor({
  label,
  value,
  maxLength,
  note,
  locked = false,
  handle = false,
  onSave,
  onClose,
}: NameEditorProps) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const name = draft.trim();
  const line = error ?? note;

  async function save() {
    if (saving || name === "") return;
    if (name === value) return onClose();
    setSaving(true);
    const problem = await onSave(name);
    setSaving(false);
    if (problem) setError(problem);
    else onClose();
  }

  return (
    <View style={styles.edit}>
      <TextField
        label={label}
        value={draft}
        autoFocus
        autoCapitalize={handle ? "none" : "sentences"}
        autoCorrect={!handle}
        spellCheck={!handle}
        autoComplete="off"
        maxLength={maxLength}
        editable={!locked && !saving}
        returnKeyType="done"
        submitBehavior="submit"
        onChangeText={(text) => {
          setDraft(handle ? text.toLowerCase() : text);
          setError(undefined);
        }}
        onSubmitEditing={() => void save()}
      />
      {line && (
        <Text
          size="small"
          color={error ? "destructive" : "mutedForeground"}
          accessibilityLiveRegion="polite"
        >
          {line}
        </Text>
      )}
      <View style={styles.buttons}>
        <TextButton label="cancel" tone="quiet" disabled={saving} onPress={onClose} />
        {!locked && (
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
