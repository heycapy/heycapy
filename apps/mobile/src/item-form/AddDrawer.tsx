import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_TITLE_MAX_LENGTH } from "@heycapy/core/items/constants";
import { bucketColor } from "@/buckets/color";
import { ListDot } from "@/buckets/ListDot";
import { ListRow } from "@/buckets/ListRow";
import { Group } from "@/components/Group";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { ToolButton } from "@/components/ToolButton";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, FONT_SIZE, SPACE } from "@/theme/constants";
import { PANEL_HEIGHT } from "./constants";
import { DetailInput } from "./DetailInput";
import { detailsOf, type DetailId } from "./details";
import type { Draft } from "./draft";
import { clockFor, type Person } from "./people";
import { withTitle } from "./title";

export type PanelId = DetailId | "bucket";

type AddDrawerProps = {
  buckets: SyncedBucket[];
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  panel: PanelId | null;
  error: string;
  busy: boolean;
  onChange: (changed: Partial<Draft>) => void;
  onMove: (bucket: SyncedBucket) => void;
  onOpen: (panel: PanelId | null) => void;
  onAdd: () => void;
};

const nameOf = ({ icon, name }: SyncedBucket) => (icon ? `${icon} ${name}` : name);

export function AddDrawer({
  buckets,
  bucket,
  people,
  draft,
  panel,
  error,
  busy,
  onChange,
  onMove,
  onOpen,
  onAdd,
}: AddDrawerProps) {
  const { font, radius } = useLookParts();
  const { height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const zone = clockFor(people, draft.assigned);
  const details = detailsOf(bucket, draft, people, zone, new Date());
  // Clearing the date takes repeat and reminders away
  const detail = details.find(({ id }) => id === panel);
  const toggle = (id: PanelId) => onOpen(panel === id ? null : id);

  return (
    <View
      // An iPhone's sheet stretches a scroll view over all of itself when no real view is around it
      collapsable={false}
      style={[styles.drawer, { paddingBottom: SPACE.medium + (panel ? bottom : 0) }]}
    >
      <TextInput
        accessibilityLabel="title"
        value={draft.title}
        onChangeText={(title) => onChange(withTitle(draft, title, zone, new Date()))}
        onFocus={() => onOpen(null)}
        placeholder={`add to ${bucket.name}`}
        placeholderTextColor={COLORS.mutedForeground}
        selectionColor={COLORS.primary}
        maxLength={ITEM_TITLE_MAX_LENGTH}
        autoFocus
        returnKeyType="done"
        submitBehavior="submit"
        onSubmitEditing={onAdd}
        style={[styles.title, font.regular]}
      />
      {error !== "" && (
        <Text accessibilityRole="alert" size="small" color="destructive">
          {error}
        </Text>
      )}
      <View style={styles.tools}>
        <View style={styles.details}>
          {buckets.length > 1 && (
            <ToolButton
              label={`bucket, ${bucket.name}`}
              mark={<ListDot color={bucketColor(bucket.colorIndex)} />}
              text={bucket.name}
              open={panel === "bucket"}
              onPress={() => toggle("bucket")}
            />
          )}
          {details.map(({ id, icon, name, value, set }) => (
            <ToolButton
              key={id}
              label={value ? `${name}, ${value}` : name}
              icon={icon}
              text={id === "due" && set ? value : undefined}
              set={set}
              open={panel === id}
              onPress={() => toggle(id)}
            />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="add"
          accessibilityState={{ busy }}
          disabled={busy}
          onPress={onAdd}
          style={({ pressed }) => [styles.add, { borderRadius: radius }, pressed && styles.pressed]}
        >
          {busy ? (
            <ActivityIndicator color={COLORS.primaryForeground} />
          ) : (
            <Icon name="arrow-up" color="primaryForeground" />
          )}
        </Pressable>
      </View>
      {(detail || panel === "bucket") && (
        <ScrollView
          key={panel}
          nestedScrollEnabled
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: height * PANEL_HEIGHT }}
          contentContainerStyle={styles.panel}
        >
          {detail ? (
            <DetailInput
              id={detail.id}
              bucket={bucket}
              people={people}
              draft={draft}
              onChange={onChange}
              onDone={() => onOpen(null)}
            />
          ) : (
            <Group>
              {buckets.map((choice) => (
                <ListRow
                  key={choice.id}
                  label={nameOf(choice)}
                  mark={<ListDot color={bucketColor(choice.colorIndex)} />}
                  open={choice.id === bucket.id}
                  onPress={() => onMove(choice)}
                />
              ))}
            </Group>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  drawer: { gap: 12, paddingHorizontal: SPACE.medium, paddingTop: SPACE.large },
  title: {
    minHeight: CONTROL_HEIGHT,
    padding: 0,
    color: COLORS.foreground,
    fontSize: FONT_SIZE.title,
  },
  tools: { flexDirection: "row", alignItems: "flex-end", gap: SPACE.small },
  details: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: SPACE.small },
  add: {
    width: CONTROL_HEIGHT,
    height: CONTROL_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
  },
  pressed: { opacity: 0.75 },
  panel: { gap: SPACE.large, paddingVertical: SPACE.small },
});
