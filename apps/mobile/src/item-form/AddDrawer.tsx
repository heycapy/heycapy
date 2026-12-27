import { useRef } from "react";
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
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, FONT_SIZE, SPACE } from "@/theme/constants";
import { PANEL_HEIGHT } from "./constants";
import { AddTools } from "./AddTools";
import { DetailInput, type InputId } from "./DetailInput";
import type { Draft } from "./draft";
import { clockFor, otherClock, type Person } from "./people";
import { withPickedDue, withTitle } from "./title";
import { cityOf } from "./when";
import { WhenRows } from "./WhenRows";

type AddDrawerProps = {
  buckets: SyncedBucket[];
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  // What is open in the keyboard's place
  panel: InputId | null;
  error: string;
  busy: boolean;
  onChange: (changed: Partial<Draft>) => void;
  onMove: (bucket: SyncedBucket) => void;
  onOpen: (panel: InputId | null) => void;
  onAdd: () => void;
};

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
  const theirs = otherClock(people, draft.assigned);
  const title = useRef<TextInputInstance>(null);

  // Back to typing once what took the keyboard's place is done
  const close = () => title.current?.focus();
  const toggle = (id: InputId) => (panel === id ? close() : onOpen(id));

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
        onFocus={() => onOpen(null)}
        placeholder={`add to ${bucket.name}`}
        placeholderTextColor={COLORS.mutedForeground}
        selectionColor={COLORS.primary}
        maxLength={ITEM_TITLE_MAX_LENGTH}
        autoFocus
        returnKeyType="done"
        submitBehavior="submit"
        onSubmitEditing={onAdd}
        style={[styles.title, font.strong]}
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
      <View style={styles.tools}>
        <AddTools
          buckets={buckets}
          bucket={bucket}
          people={people}
          draft={draft}
          zone={zone}
          panel={panel}
          onChange={onChange}
          onMove={onMove}
          onOpen={onOpen}
          onClose={close}
        />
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
      {panel !== null && (
        <ScrollView
          key={panel}
          nestedScrollEnabled
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: height * PANEL_HEIGHT }}
          contentContainerStyle={styles.panel}
        >
          <DetailInput
            id={panel}
            bucket={bucket}
            draft={draft}
            zone={zone}
            onChange={onChange}
            onClose={close}
          />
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
  tools: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.small,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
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
