import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import type { BucketSettingsPatch } from "@heycapy/core/buckets/settings";
import { MenuRow } from "@/settings/MenuRow";
import { Rows } from "@/settings/Rows";
import { SwitchRow } from "@/settings/SwitchRow";
import { ValueRow } from "@/settings/ValueRow";
import { RECURRENCE_NAMES, RECURRENCE_NOTES, SORT_NAMES } from "./constants";
import { namedChoices } from "@/settings/named-choices";
import type { BucketValues } from "./values";

export type BucketPageProps = BucketValues & {
  // Left out for someone who can only look
  onChange?: (patch: BucketSettingsPatch) => void;
};

export function ItemsPage({ settings, onChange }: BucketPageProps) {
  const { sortBy, showCompleted, recurrenceMode } = settings;
  if (!onChange) {
    return (
      <View style={styles.page}>
        <Rows>
          <ValueRow label="sort by" value={SORT_NAMES[sortBy]} />
          <ValueRow label="show done items" value={showCompleted ? "yes" : "no"} />
          <ValueRow label="repeating items" value={RECURRENCE_NAMES[recurrenceMode]} />
        </Rows>
        <Text size="small" color="mutedForeground">
          {RECURRENCE_NOTES[recurrenceMode]}
        </Text>
      </View>
    );
  }
  return (
    <View style={styles.page}>
      <Rows>
        <MenuRow
          label="sort by"
          value={SORT_NAMES[sortBy]}
          choices={namedChoices(SORT_NAMES, sortBy, (picked) => onChange({ sortBy: picked }))}
        />
        <SwitchRow
          label="show done items"
          on={showCompleted}
          onChange={(on) => onChange({ showCompleted: on })}
        />
        <MenuRow
          label="repeating items"
          value={RECURRENCE_NAMES[recurrenceMode]}
          choices={namedChoices(RECURRENCE_NAMES, recurrenceMode, (picked) =>
            onChange({ recurrenceMode: picked })
          )}
        />
      </Rows>
      <Text size="small" color="mutedForeground">
        {RECURRENCE_NOTES[recurrenceMode]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ page: { gap: 4 } });
