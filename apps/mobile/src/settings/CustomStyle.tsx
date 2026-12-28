import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CUSTOM_PROMPT_MAX_LENGTH } from "@heycapy/core/capy/settings";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";

type CustomStyleProps = {
  // What capy talks like now, undefined while another tone is in use
  saved: string | undefined;
  written: string;
  // Answers with what was wrong, if anything
  onSave: (prompt: string) => Promise<string | undefined>;
};

export function CustomStyle({ saved, written, onSave }: CustomStyleProps) {
  const [draft, setDraft] = useState(written);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const prompt = draft.trim();

  async function save() {
    setSaving(true);
    setError(await onSave(prompt));
    setSaving(false);
  }

  return (
    <View style={styles.custom}>
      <TextField
        label="how capy should talk"
        placeholder="like a pirate, short answers"
        value={draft}
        multiline
        maxLength={CUSTOM_PROMPT_MAX_LENGTH}
        editable={!saving}
        onChangeText={(text) => {
          setDraft(text);
          setError(undefined);
        }}
      />
      {error && (
        <Text size="small" color="destructive" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <View style={styles.save}>
        <TextButton
          label={saving ? "saving" : "save"}
          disabled={saving || prompt === "" || prompt === saved}
          onPress={() => void save()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  custom: { gap: 8, paddingVertical: 8 },
  save: { alignItems: "flex-end" },
});
