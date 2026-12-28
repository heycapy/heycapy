import { Pressable, StyleSheet, View } from "react-native";
import { CURRENCIES } from "@heycapy/core/rules/schemas";
import { Segments } from "@/components/Segments";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import { FormRow } from "@/item-form/FormRow";
import { MenuRow } from "@/settings/MenuRow";
import { namedChoices } from "@/settings/named-choices";
import { ROW } from "@/settings/row";
import { Rows } from "@/settings/Rows";
import { SwitchRow } from "@/settings/SwitchRow";
import { FIELD_NAME_MAX_LENGTH, FIELD_TYPE_NAMES } from "./constants";
import { hasChoices, type FieldDraft } from "./field-draft";
import type { FieldEditor } from "./useFieldEditor";

const CURRENCY_OPTIONS = CURRENCIES.map((sign) => ({ value: sign, label: sign }));

export function FieldPage({ draft, editor }: { draft: FieldDraft; editor: FieldEditor }) {
  const { error, set } = editor;
  return (
    <View style={styles.page}>
      <FormRow label="name">
        <TextField
          label="name"
          value={draft.name}
          autoFocus={draft.key === undefined}
          maxLength={FIELD_NAME_MAX_LENGTH}
          autoCapitalize="none"
          autoComplete="off"
          returnKeyType="done"
          onChangeText={(name) => set({ name })}
        />
      </FormRow>
      <MenuRow
        label="kind"
        value={FIELD_TYPE_NAMES[draft.type]}
        choices={namedChoices(FIELD_TYPE_NAMES, draft.type, (type) => set({ type }))}
      />
      {hasChoices(draft.type) && (
        <FormRow label="choices, with commas between">
          <TextField
            label="choices, with commas between"
            value={draft.choices}
            placeholder="low, medium, high"
            autoCapitalize="none"
            autoComplete="off"
            returnKeyType="done"
            onChangeText={(choices) => set({ choices })}
          />
        </FormRow>
      )}
      {draft.type === "currency" && (
        <Segments
          label="currency"
          options={CURRENCY_OPTIONS}
          isSelected={(sign) => draft.currency === sign}
          onPress={(currency) => set({ currency })}
        />
      )}
      {error && (
        <Text size="small" color="destructive" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Rows>
        <SwitchRow
          label="show in the list"
          on={draft.inList}
          onChange={(inList) => set({ inList })}
        />
        <SwitchRow
          label="has to be filled in"
          on={draft.required}
          onChange={(required) => set({ required })}
        />
        {draft.key !== undefined && (
          <Pressable
            accessibilityRole="button"
            onPress={editor.remove}
            style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
          >
            <Text color="destructive">remove field</Text>
          </Pressable>
        )}
      </Rows>
    </View>
  );
}

const styles = StyleSheet.create({ page: { gap: 8 } });
