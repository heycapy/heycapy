import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_TITLE_MAX_LENGTH } from "@heycapy/core/items/constants";
import { bucketColor } from "@/buckets/color";
import { TickMark } from "@/buckets/TickMark";
import { Group } from "@/components/Group";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, FONT_SIZE, SPACE } from "@/theme/constants";
import { DetailInput } from "./DetailInput";
import { DetailRow } from "./DetailRow";
import { detailsOf, type DetailId } from "./details";
import type { Draft } from "./draft";
import { clockFor, type Person } from "./people";

type ItemDrawerProps = {
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  done: boolean;
  error: string | null;
  onChange: (changed: Partial<Draft>) => void;
  // Left out for an item that is gone
  onTick?: () => void;
  onDelete?: () => void;
};

export function ItemDrawer({
  bucket,
  people,
  draft,
  done,
  error,
  onChange,
  onTick,
  onDelete,
}: ItemDrawerProps) {
  const { font } = useLookParts();
  const { bottom } = useSafeAreaInsets();
  const [open, setOpen] = useState<DetailId | null>(null);
  const zone = clockFor(people, draft.assigned);
  const rows = detailsOf(bucket, draft, people, zone, new Date()).filter(({ id }) => id !== "more");
  const input = (id: DetailId): ReactNode => (
    <DetailInput
      id={id}
      bucket={bucket}
      people={people}
      draft={draft}
      labelled={id === "more"}
      onChange={onChange}
      onDone={() => setOpen(null)}
    />
  );

  return (
    <ScrollView
      nestedScrollEnabled
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, { paddingBottom: bottom + SPACE.large }]}
    >
      <View style={styles.top}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel="done"
          accessibilityState={{ checked: done, disabled: !onTick }}
          disabled={!onTick}
          onPress={onTick}
          style={({ pressed }) => [styles.tick, pressed && styles.pressed]}
        >
          <TickMark checked={done} color={bucketColor(bucket.colorIndex)} />
        </Pressable>
        <TextInput
          accessibilityLabel="title"
          value={draft.title}
          onChangeText={(title) => onChange({ title })}
          placeholder="title"
          placeholderTextColor={COLORS.mutedForeground}
          selectionColor={COLORS.primary}
          maxLength={ITEM_TITLE_MAX_LENGTH}
          multiline
          scrollEnabled={false}
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          style={[styles.title, font.strong]}
        />
      </View>
      {error !== null && (
        <Text accessibilityRole="alert" size="small" color="destructive">
          {error}
        </Text>
      )}
      <Group>
        {rows.map((detail) => (
          <DetailRow
            key={detail.id}
            detail={detail}
            open={open === detail.id}
            onPress={() => setOpen(open === detail.id ? null : detail.id)}
          >
            {input(detail.id)}
          </DetailRow>
        ))}
      </Group>
      {input("more")}
      {onDelete && (
        <Group>
          <Pressable
            accessibilityRole="button"
            onPress={onDelete}
            style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
          >
            <Icon name="trash" color="destructive" />
            <Text color="destructive">delete</Text>
          </Pressable>
        </Group>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: SPACE.medium, paddingHorizontal: SPACE.medium, paddingTop: SPACE.large },
  top: { flexDirection: "row", alignItems: "flex-start" },
  tick: { width: 40, minHeight: CONTROL_HEIGHT, paddingTop: 12 },
  title: {
    flex: 1,
    minHeight: CONTROL_HEIGHT,
    padding: 0,
    paddingTop: 10,
    color: COLORS.foreground,
    fontSize: FONT_SIZE.title,
    textAlignVertical: "top",
  },
  delete: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: SPACE.medium,
  },
  pressed: { opacity: 0.6 },
});
