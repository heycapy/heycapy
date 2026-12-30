import { useState, type ReactNode } from "react";
import { Keyboard, Pressable, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { ITEM_TITLE_MAX_LENGTH } from "@heycapy/core/items/constants";
import { parseFields } from "@heycapy/core/rules/parse";
import type { FieldDef } from "@heycapy/core/rules/schemas";
import type { WireReminderSettings } from "@heycapy/core/sync/wire";
import { deadlineDate } from "@heycapy/core/time/editor";
import { bucketColor } from "@/buckets/color";
import { TickMark } from "@/buckets/TickMark";
import { FormScroll } from "@/components/FormScroll";
import { Group } from "@/components/Group";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { UrgentNote } from "@/reminders/UrgentNote";
import { CONTROL_HEIGHT, FONT_SIZE, SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { useTheme } from "@/theme/ThemeProvider";
import { DetailInput, type InputId } from "./DetailInput";
import { DetailButton, DetailRow } from "./DetailRow";
import { detailsOf } from "./details";
import { neededFields, type Draft } from "./draft";
import { FieldRows } from "./FieldRows";
import { isMenu, menuOf, type CustomId, type MenuId } from "./menus";
import { MissedAlarm } from "./MissedAlarm";
import { NotesInput } from "./NotesInput";
import { clockFor, otherClock, type Person } from "./people";
import { missedAlarm, remindsYou, reminderTimes } from "./reminder-times";
import { HAS_REPEAT_SHEET, RepeatSheet } from "./RepeatSheet";
import { withPickedDue, withPickedRepeat } from "./title";
import { cityOf, todayIn } from "./when";
import { UrgentSwitch } from "./UrgentSwitch";
import { useUrgentSwitch } from "./use-urgent-switch";
import { WhenTools } from "./WhenTools";

const TICK_WIDTH = 40;

// What unfolds under a row for its "custom…"
const CUSTOM: Partial<Record<MenuId, CustomId>> = {
  repeat: "custom repeat",
  reminders: "custom reminder",
};

type ItemDrawerProps = {
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  settings: WireReminderSettings | undefined;
  done: boolean;
  error: string | null;
  onChange: (changed: Partial<Draft>) => void;
  onExpand: () => void;
  // Left out for an item that is gone
  onTick?: () => void;
  onDelete?: () => void;
};

export function ItemDrawer({
  bucket,
  people,
  draft,
  settings,
  done,
  error,
  onChange,
  onExpand,
  onTick,
  onDelete,
}: ItemDrawerProps) {
  const { theme } = useTheme();
  const { colors } = theme;
  const styles = useStyles();
  const { font } = useLookParts();
  const { bottom } = useSafeAreaInsets();
  const [open, setOpen] = useState<InputId | null>(null);
  const [repeating, setRepeating] = useState(false);
  const fields = parseFields(bucket.fieldSchema);
  // Picked once, so a field that is emptied doesn't go away while it is being changed
  const [needed] = useState(() => neededFields(fields, draft.properties));
  const [more, setMore] = useState(false);
  const isShown = ({ key }: FieldDef) => more || needed.includes(key);
  const hidden = fields.filter((field) => !isShown(field));
  const zone = clockFor(people, draft.assigned);
  const theirs = otherClock(people, draft.assigned);
  const now = new Date();
  const timeOf = reminderTimes({ bucket, people, draft, settings, now });
  const missed = missedAlarm({ bucket, people, draft, settings, now });
  const yours = remindsYou(people, draft.assigned);
  const setUrgent = useUrgentSwitch(yours, onChange);
  const rows = detailsOf(bucket, draft, people, zone, now);

  function toggle(id: InputId) {
    Keyboard.dismiss();
    setOpen(open === id ? null : id);
  }

  // A repeat or a reminder of one's own needs more room than half a drawer has
  function openCustom(id: CustomId | null) {
    if (id === null) return setOpen(null);
    Keyboard.dismiss();
    onExpand();
    setOpen(id);
  }

  const input = (id: InputId): ReactNode => (
    <DetailInput
      id={id}
      bucket={bucket}
      people={people}
      draft={draft}
      zone={zone}
      timeOf={timeOf}
      onChange={onChange}
      onClose={() => setOpen(null)}
    />
  );
  return (
    <FormScroll
      nestedScrollEnabled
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
          <TickMark checked={done} color={bucketColor(theme, bucket.colorIndex)} />
        </Pressable>
        <TextInput
          accessibilityLabel="title"
          value={draft.title}
          onChangeText={(title) => onChange({ title })}
          placeholder="title"
          placeholderTextColor={colors.mutedForeground}
          selectionColor={colors.primary}
          maxLength={ITEM_TITLE_MAX_LENGTH}
          multiline
          scrollEnabled={false}
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          style={[styles.title, font.strong]}
        />
      </View>
      <NotesInput
        value={draft.notes}
        onChange={(notes) => onChange({ notes })}
        scrollEnabled={false}
        style={styles.notes}
      />
      {error !== null && (
        <Text accessibilityRole="alert" size="small" color="destructive">
          {error}
        </Text>
      )}
      {theirs && (
        <Text size="small" color="mutedForeground">
          on their clock, {cityOf(theirs)}
        </Text>
      )}
      <WhenTools
        value={draft.due}
        zone={zone}
        open={open === "calendar" || open === "clock" ? open : null}
        onOpen={toggle}
        onChange={(due) => onChange(withPickedDue(draft, due, zone))}
      >
        {draft.due !== "" && <UrgentSwitch on={draft.urgent} onChange={setUrgent} />}
      </WhenTools>
      {(open === "calendar" || open === "clock") && input(open)}
      <Group>
        {rows.map((detail) => {
          const { id } = detail;
          if (id === "more" && hidden.length > 0) {
            const names = hidden.map(({ label }) => label).join(", ");
            return (
              <DetailButton
                key={id}
                detail={{ ...detail, value: names }}
                onPress={() => {
                  Keyboard.dismiss();
                  onExpand();
                  setMore(true);
                }}
              />
            );
          }
          if (!isMenu(id)) return null;
          if (id === "repeat" && HAS_REPEAT_SHEET) {
            return (
              <DetailButton
                key={id}
                detail={detail}
                onPress={() => {
                  Keyboard.dismiss();
                  setRepeating(true);
                }}
              />
            );
          }
          const custom = CUSTOM[id];
          return (
            <DetailRow
              key={id}
              detail={detail}
              choices={menuOf(id, {
                bucket,
                people,
                draft,
                now,
                onChange,
                onCustom: openCustom,
              })}
            >
              {custom && open === custom && input(custom)}
            </DetailRow>
          );
        })}
      </Group>
      <RepeatSheet
        open={repeating}
        value={draft.recurring}
        day={draft.due ? deadlineDate(draft.due, zone) : todayIn(now, zone)}
        onChange={(recurring) => onChange(withPickedRepeat(draft, recurring, zone, new Date()))}
        onClose={() => setRepeating(false)}
      />
      <MissedAlarm clock={missed} />
      {draft.urgent && draft.due && yours && <UrgentNote />}
      <FieldRows fields={fields.filter(isShown)} draft={draft} onChange={onChange} />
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
    </FormScroll>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    content: { gap: SPACE.medium, paddingHorizontal: SPACE.medium, paddingTop: SPACE.large },
    top: { flexDirection: "row", alignItems: "flex-start" },
    tick: { width: TICK_WIDTH, minHeight: CONTROL_HEIGHT, paddingTop: 12 },
    // In line with the title, next to the tick
    notes: { marginLeft: TICK_WIDTH, marginTop: -SPACE.small },
    title: {
      flex: 1,
      minHeight: CONTROL_HEIGHT,
      padding: 0,
      paddingTop: 10,
      color: colors.foreground,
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
  })
);
