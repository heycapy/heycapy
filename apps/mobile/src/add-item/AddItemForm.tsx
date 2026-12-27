import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_DESCRIPTION_MAX_LENGTH, ITEM_TITLE_MAX_LENGTH } from "@heycapy/core/items/constants";
import { parseFields, parseNotificationRules } from "@heycapy/core/rules/parse";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import { AssigneeInput } from "./AssigneeInput";
import { SAVE_FAILED, TITLE_HAS_DATE } from "./constants";
import { buildItem, fieldHint, newDraft, withDue, withRepeat, type Draft } from "./draft";
import { dropDraft, keepDraft, readDraft } from "./drafts";
import { FieldInput } from "./FieldInput";
import { FormRow } from "./FormRow";
import { newItemId } from "./item-id";
import { clockFor, otherClock, type Person } from "./people";
import { ReminderInput } from "./ReminderInput";
import { RepeatInput } from "./RepeatInput";
import { withAssigned, withTitle } from "./title";
import { cityOf } from "./when";
import { WhenInput } from "./WhenInput";

type AddItemFormProps = { bucket: SyncedBucket; people: Person[]; onClose: () => void };

export function AddItemForm({ bucket, people, onClose }: AddItemFormProps) {
  const { userId, change } = useSync();
  const [draft, setDraft] = useState(() => readDraft(userId, bucket.id) ?? newDraft(bucket));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const zone = clockFor(people, draft.assigned);
  const theirs = otherClock(people, draft.assigned);

  function update(changed: Partial<Draft>) {
    const next = { ...draft, ...changed };
    setDraft(next);
    setError("");
    keepDraft(userId, bucket.id, next);
  }

  async function add() {
    if (saving) return;
    const built = buildItem(bucket, draft, people, newItemId());
    if (!built.ok) return setError(built.error);
    setSaving(true);
    const saved = await change(built.mutation);
    setSaving(false);
    if (!saved) return setError(SAVE_FAILED);
    dropDraft(userId, bucket.id);
    onClose();
  }

  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior="padding"
      // On an iPhone the scroll view makes room for the keyboard itself
      enabled={Platform.OS === "android"}
    >
      <View style={styles.header}>
        <TextButton label="cancel" onPress={onClose} />
        <Text accessibilityRole="header" strong numberOfLines={1} style={styles.heading}>
          {bucket.icon ? `${bucket.icon} ${bucket.name}` : bucket.name}
        </Text>
        <Button label="add" loading={saving} onPress={() => void add()} />
      </View>
      {error !== "" && (
        <Text accessibilityRole="alert" size="small" color="destructive" style={styles.error}>
          {error}
        </Text>
      )}
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <FormRow label="title" hint={draft.dueBefore === null ? undefined : TITLE_HAS_DATE}>
          <TextField
            label="title"
            value={draft.title}
            onChangeText={(title) => update(withTitle(draft, title, zone, new Date()))}
            maxLength={ITEM_TITLE_MAX_LENGTH}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={() => void add()}
          />
        </FormRow>
        {people.length > 1 && (
          <FormRow label="for" hint={draft.assigned?.length === 0 ? "no one" : undefined}>
            <AssigneeInput
              people={people}
              value={draft.assigned}
              onChange={(assigned) => update(withAssigned(draft, people, assigned, new Date()))}
            />
          </FormRow>
        )}
        <FormRow label="due" hint={theirs ? `on their clock, ${cityOf(theirs)}` : undefined}>
          <WhenInput
            label="due"
            value={draft.due}
            time="optional"
            shortcuts
            zone={zone}
            onChange={(due) =>
              update({ ...withDue(draft, due, zone), duePicked: true, dueBefore: null })
            }
          />
        </FormRow>
        {draft.due !== "" && (
          <FormRow label="repeat">
            <RepeatInput
              value={draft.recurring}
              onChange={(recurring) => update(withRepeat(draft.due, recurring, zone))}
            />
          </FormRow>
        )}
        {draft.due !== "" && (
          <FormRow label="reminders" hint={draft.reminders ? undefined : "as set for the bucket"}>
            <ReminderInput
              value={
                draft.reminders ??
                parseNotificationRules(bucket.notificationsRules).defaultReminders
              }
              allDay={!draft.due.includes("T")}
              onChange={(reminders) => update({ reminders })}
            />
          </FormRow>
        )}
        {parseFields(bucket.fieldSchema).map((field) => (
          <FormRow
            key={field.key}
            label={field.icon ? `${field.icon} ${field.label}` : field.label}
            hint={fieldHint(field)}
          >
            <FieldInput
              field={field}
              value={draft.properties[field.key]}
              onChange={(value) =>
                update({ properties: { ...draft.properties, [field.key]: value } })
              }
            />
          </FormRow>
        ))}
        <FormRow label="notes">
          <TextField
            label="notes"
            value={draft.notes}
            onChangeText={(notes) => update({ notes })}
            maxLength={ITEM_DESCRIPTION_MAX_LENGTH}
            multiline
          />
        </FormRow>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.medium,
    padding: SPACE.medium,
  },
  heading: { flex: 1, textAlign: "center" },
  error: { paddingHorizontal: SPACE.medium, paddingBottom: SPACE.small },
  content: { gap: SPACE.large, padding: SPACE.medium, paddingBottom: SPACE.large * 2 },
});
