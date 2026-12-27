import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_TITLE_MAX_LENGTH } from "@heycapy/core/items/constants";
import { bucketColor } from "@/buckets/color";
import { ListDot } from "@/buckets/ListDot";
import { ListRow } from "@/buckets/ListRow";
import { Group } from "@/components/Group";
import { Icon } from "@/components/Icon";
import { Popover } from "@/components/Popover";
import { Text } from "@/components/Text";
import { ToolButton } from "@/components/ToolButton";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, FONT_SIZE, SPACE } from "@/theme/constants";
import { PANEL_HEIGHT } from "./constants";
import { DetailInput, type InputId } from "./DetailInput";
import { detailsOf, type DetailId } from "./details";
import type { Draft } from "./draft";
import { clockFor, otherClock, type Person } from "./people";
import { withPickedDue, withTitle } from "./title";
import { cityOf } from "./when";
import { WhenRows } from "./WhenRows";

// These float over the drawer, everything else takes the keyboard's place
type MenuId = "repeat" | "reminders";
export type PanelId = Exclude<InputId, MenuId> | "bucket";

const isMenu = (id: DetailId | InputId): id is MenuId => id === "repeat" || id === "reminders";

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
  const theirs = otherClock(people, draft.assigned);
  const title = useRef<TextInputInstance>(null);
  const [menu, setMenu] = useState<MenuId | null>(null);

  function toggle(id: PanelId) {
    setMenu(null);
    if (panel === id) title.current?.focus();
    else onOpen(id);
  }

  function open(id: InputId | null) {
    if (id !== null && isMenu(id)) return setMenu(id);
    setMenu(null);
    if (id !== null) return onOpen(id);
    // Back to typing once something is picked in the keyboard's place
    if (panel !== null) title.current?.focus();
  }

  const input = (id: InputId) => (
    <DetailInput
      id={id}
      bucket={bucket}
      people={people}
      draft={draft}
      onChange={onChange}
      onOpen={open}
    />
  );

  return (
    <View
      // An iPhone's sheet stretches a scroll view over all of itself when no real view is around it
      collapsable={false}
      style={[styles.drawer, { paddingBottom: SPACE.medium + (panel ? bottom : 0) }]}
    >
      <TextInput
        ref={title}
        accessibilityLabel="title"
        value={draft.title}
        onChangeText={(title) => onChange(withTitle(draft, title, zone, new Date()))}
        onFocus={() => {
          setMenu(null);
          onOpen(null);
        }}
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
      {theirs && (
        <Text size="small" color="mutedForeground">
          on their clock, {cityOf(theirs)}
        </Text>
      )}
      <WhenRows
        value={draft.due}
        zone={zone}
        open={panel === "calendar" || panel === "clock" ? panel : null}
        onOpen={toggle}
        onChange={(due) => onChange(withPickedDue(draft, due, zone))}
      />
      {menu && (
        <Pressable
          accessibilityLabel="close"
          onPress={() => setMenu(null)}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View style={styles.tools}>
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="always"
          showsHorizontalScrollIndicator={false}
          style={styles.details}
          contentContainerStyle={styles.buttons}
        >
          {buckets.length > 1 && (
            <ToolButton
              label={`bucket, ${bucket.name}`}
              mark={<ListDot color={bucketColor(bucket.colorIndex)} />}
              text={bucket.name}
              open={panel === "bucket"}
              onPress={() => toggle("bucket")}
            />
          )}
          {details.map(({ id, icon, name, value, set }) => {
            if (id === "due") return null;
            return (
              <ToolButton
                key={id}
                label={value ? `${name}, ${value}` : name}
                icon={icon}
                text={isMenu(id) && set ? value : undefined}
                set={set}
                open={menu === id || panel === id}
                onPress={() => {
                  if (!isMenu(id)) return toggle(id);
                  setMenu(menu === id ? null : id);
                }}
              />
            );
          })}
        </ScrollView>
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
        {menu && <Popover>{input(menu)}</Popover>}
      </View>
      {panel !== null && (
        <ScrollView
          key={panel}
          nestedScrollEnabled
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: height * PANEL_HEIGHT }}
          contentContainerStyle={styles.panel}
        >
          {panel !== "bucket" ? (
            input(panel)
          ) : (
            <Group>
              {buckets.map((choice) => (
                <ListRow
                  key={choice.id}
                  label={nameOf(choice)}
                  mark={<ListDot color={bucketColor(choice.colorIndex)} />}
                  open={choice.id === bucket.id}
                  onPress={() => {
                    onMove(choice);
                    title.current?.focus();
                  }}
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
  details: { flex: 1 },
  buttons: { gap: SPACE.small },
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
