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
import { parseFields } from "@heycapy/core/rules/parse";
import type { WireReminderSettings } from "@heycapy/core/sync/wire";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useKeyboardShown } from "@/components/use-keyboard-shown";
import { useLookParts } from "@/looks/LookProvider";
import { UrgentNote } from "@/reminders/UrgentNote";
import { CONTROL_HEIGHT, FONT_SIZE, SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { useColors } from "@/theme/ThemeProvider";
import { FIELDS_HEIGHT, NOTES_HEIGHT, PANEL_HEIGHT } from "./constants";
import { AddTools } from "./AddTools";
import { DetailInput, type InputId } from "./DetailInput";
import type { Draft } from "./draft";
import { FieldRows } from "./FieldRows";
import { MissedAlarm } from "./MissedAlarm";
import { NotesInput } from "./NotesInput";
import { clockFor, otherClock, type Person } from "./people";
import { missedAlarm, remindsYou, reminderTimes } from "./reminder-times";
import { sentTitle, withoutSent, type SentTitle } from "./sent-title";
import { withPickedDue, withTitle } from "./title";
import { cityOf } from "./when";
import { UrgentSwitch } from "./UrgentSwitch";
import { useUrgentSwitch } from "./use-urgent-switch";
import { WhenTools } from "./WhenTools";

type AddDrawerProps = {
  buckets: SyncedBucket[];
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  settings: WireReminderSettings | undefined;
  // What is open in the keyboard's place
  panel: InputId | null;
  // The bucket's own fields are shown
  more: boolean;
  error: string;
  busy: boolean;
  // The title of the one before, "" for the first
  added: string;
  onChange: (changed: Partial<Draft>) => void;
  onMove: (bucket: SyncedBucket) => void;
  onOpen: (panel: InputId | null) => void;
  onMore: (shown: boolean) => void;
  onAdd: () => void;
  // Adds it and goes on with another
  onNext: () => void;
};

export function AddDrawer({
  buckets,
  bucket,
  people,
  draft,
  settings,
  panel,
  more,
  error,
  busy,
  added,
  onChange,
  onMove,
  onOpen,
  onMore,
  onAdd,
  onNext,
}: AddDrawerProps) {
  const colors = useColors();
  const styles = useStyles();
  const { font, radius } = useLookParts();
  const { height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const zone = clockFor(people, draft.assigned);
  const now = new Date();
  const timeOf = reminderTimes({ bucket, people, draft, settings, now });
  const missed = missedAlarm({ bucket, people, draft, settings, now });
  const theirs = otherClock(people, draft.assigned);
  const yours = remindsYou(people, draft.assigned);
  const setUrgent = useUrgentSwitch(yours, onChange);
  const typing = useKeyboardShown(true);
  const fields = parseFields(bucket.fieldSchema);
  // They need the room of the day and the time, and give it back to a panel
  const showFields = more && panel === null && fields.length > 0;
  const title = useRef<TextInputInstance>(null);
  const sent = useRef<SentTitle | null>(null);

  // Back to typing once what took the keyboard's place is done
  const close = () => title.current?.focus();
  const toggle = (id: InputId) => (panel === id ? close() : onOpen(id));

  function type(typed: string) {
    const now = new Date();
    const left = withoutSent(typed, draft.title, sent.current, now.getTime());
    sent.current = left.sent;
    onChange(withTitle(draft, left.text, zone, now));
  }

  function next() {
    sent.current = draft.title ? sentTitle(draft.title, Date.now()) : null;
    onNext();
  }

  function toggleMore() {
    onMore(!more);
    if (more) close();
  }

  const picksWhen = panel === "calendar" || panel === "clock";
  // No keyboard insets here: the sheet itself moves above the keyboard
  const input = panel !== null && (
    <ScrollView
      key={panel}
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
      style={{ maxHeight: height * PANEL_HEIGHT }}
      contentContainerStyle={styles.panel}
    >
      <DetailInput
        id={panel}
        bucket={bucket}
        people={people}
        draft={draft}
        zone={zone}
        timeOf={timeOf}
        onChange={onChange}
        onClose={close}
      />
    </ScrollView>
  );

  return (
    <View
      // An iPhone's sheet stretches a scroll view over all of itself when no real view is around it
      collapsable={false}
      style={[styles.drawer, { paddingBottom: SPACE.medium + (typing ? 0 : bottom) }]}
    >
      <TextInput
        ref={title}
        accessibilityLabel="title"
        value={draft.title}
        onChangeText={type}
        onFocus={() => onOpen(null)}
        placeholder={added ? `added “${added}”` : `add to ${bucket.name}`}
        placeholderTextColor={colors.mutedForeground}
        selectionColor={colors.primary}
        maxLength={ITEM_TITLE_MAX_LENGTH}
        autoFocus
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={next}
        style={[styles.title, font.strong]}
      />
      <NotesInput
        value={draft.notes}
        onChange={(notes) => onChange({ notes })}
        onFocus={() => onOpen(null)}
        style={styles.notes}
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
      <MissedAlarm clock={missed} />
      {draft.urgent && draft.due && yours && <UrgentNote />}
      {showFields ? (
        <ScrollView
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: height * (typing ? FIELDS_HEIGHT : PANEL_HEIGHT) }}
          contentContainerStyle={styles.panel}
        >
          <FieldRows fields={fields} draft={draft} onChange={onChange} />
        </ScrollView>
      ) : (
        <WhenTools
          value={draft.due}
          zone={zone}
          open={picksWhen ? panel : null}
          onOpen={toggle}
          onChange={(due) => onChange(withPickedDue(draft, due, zone))}
        >
          {draft.due !== "" && <UrgentSwitch on={draft.urgent} onChange={setUrgent} />}
        </WhenTools>
      )}
      {picksWhen && input}
      <View style={styles.tools}>
        <AddTools
          buckets={buckets}
          bucket={bucket}
          people={people}
          draft={draft}
          zone={zone}
          panel={panel}
          more={more}
          onChange={onChange}
          onMove={onMove}
          onOpen={onOpen}
          onClose={close}
          onMore={toggleMore}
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
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <Icon name="arrow-up" color="primaryForeground" />
          )}
        </Pressable>
      </View>
      {!picksWhen && input}
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    drawer: { gap: 12, paddingHorizontal: SPACE.medium, paddingTop: SPACE.large },
    title: {
      minHeight: CONTROL_HEIGHT,
      padding: 0,
      color: colors.foreground,
      fontSize: FONT_SIZE.title,
    },
    notes: { maxHeight: NOTES_HEIGHT },
    tools: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.small,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    add: {
      width: CONTROL_HEIGHT,
      height: CONTROL_HEIGHT,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primary,
    },
    pressed: { opacity: 0.75 },
    panel: { gap: SPACE.large, paddingVertical: SPACE.small },
  })
);
