import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Reorder, ReorderScroll } from "@/components/Reorder";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useArranging } from "@/buckets/useArranging";
import { ROW } from "@/settings/row";
import { Rows } from "@/settings/Rows";
import { ValueRow } from "@/settings/ValueRow";
import { FIELD_TYPE_NAMES, NO_FIELDS } from "./constants";
import type { FieldEditor } from "./useFieldEditor";

type FieldsPageProps = { editor: FieldEditor; owned: boolean };

export function FieldsPage({ editor, owned }: FieldsPageProps) {
  const { fields, removed, saved } = editor;
  const { order, onMove, onDrop } = useArranging(
    fields.map(({ key }) => key),
    async (keys) => editor.move(keys)
  );
  const byKey = new Map(fields.map((field) => [field.key, field]));

  return (
    <>
      {fields.length === 0 && (
        <Text size="small" color="mutedForeground">
          {NO_FIELDS}
        </Text>
      )}
      {!owned && (
        <ScrollView style={styles.list}>
          <Rows>
            {fields.map(({ key, label, type }) => (
              <ValueRow key={key} label={label} value={FIELD_TYPE_NAMES[type]} />
            ))}
          </Rows>
        </ScrollView>
      )}
      {owned && fields.length > 0 && (
        <ReorderScroll bottom={0} style={styles.list}>
          <Reorder
            ids={[...byKey.keys()].sort()}
            order={order}
            labelOf={(key) => byKey.get(key)?.label ?? ""}
            onMove={onMove}
            onDrop={onDrop}
            renderRow={(key) => {
              const field = byKey.get(key);
              if (!field) return null;
              const kind = FIELD_TYPE_NAMES[field.type];
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${field.label}, ${kind}`}
                  onPress={() => editor.edit(field)}
                  style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
                >
                  <Text numberOfLines={1} style={ROW.label}>
                    {field.label}
                  </Text>
                  <Text color="mutedForeground">{kind}</Text>
                  <View style={ROW.arrow}>
                    <Icon name="right" color="mutedForeground" size={16} />
                  </View>
                </Pressable>
              );
            }}
          />
        </ReorderScroll>
      )}
      {owned && (
        <View style={styles.foot}>
          <TextButton label="add a field" onPress={editor.add} />
          {saved !== undefined && (
            <View accessibilityLiveRegion="polite" style={styles.said}>
              <Icon name="check" color="primarySoftForeground" size={16} />
              <Text size="small" color="mutedForeground" numberOfLines={1} style={styles.saved}>
                {saved}
              </Text>
            </View>
          )}
          {removed !== undefined && (
            <View accessibilityLiveRegion="polite" style={styles.said}>
              <Text size="small" color="mutedForeground">
                field removed
              </Text>
              <TextButton label="undo" spoken={`undo removing ${removed}`} onPress={editor.undo} />
            </View>
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 0, flexShrink: 1 },
  foot: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 8 },
  saved: { flexShrink: 1 },
  said: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
  },
});
