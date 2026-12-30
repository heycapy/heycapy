import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle } from "react-native-reanimated";
import { ITEM_STATUS } from "@heycapy/core/items/constants";
import { dueLabel, type DueTone } from "@heycapy/core/items/due-label";
import type { SyncedItem } from "@heycapy/core/items/list";
import { parseRecurring } from "@heycapy/core/items/occurrence";
import { repeatLabel } from "@heycapy/core/items/repeat-label";
import { isClosedStatus } from "@heycapy/core/items/status";
import { itemDeadline } from "@heycapy/core/time/editor";
import { useHeld } from "@/components/DragList";
import { RingingAlarm } from "@/components/RingingAlarm";
import { Text } from "@/components/Text";
import { CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import type { ColorName } from "@/theme/themes";
import { themedStyles } from "@/theme/themed-styles";
import { useColors } from "@/theme/ThemeProvider";
import { FOR_NO_ONE } from "./constants";
import { compactDue, roomyDue } from "./due-text";
import { Faces } from "./Faces";
import { useItemSize } from "./item-size";
import { remindText } from "./later";
import type { Other } from "./others";
import type { ShownField } from "./shown-fields";
import { TickMark } from "./TickMark";

const TONE_COLOR: Record<DueTone, ColorName> = {
  late: "destructive",
  today: "primary",
  near: "primary",
  later: "mutedForeground",
  closed: "mutedForeground",
};

const TICK_WIDTH = 56;
const ALARM_HEIGHT = 18;
const COMPACT_HEIGHT = 44;
// Takes no room, but makes what it is in as tall as a line of text
const EMPTY_LINE = "\u200B";

type ItemRowProps = {
  item: SyncedItem;
  color: string;
  now: Date;
  // Shown in a list of more than one bucket
  bucketName?: string;
  inToday: boolean;
  // Who it is for when it is not for this person, null when there is nothing to say
  others: Other[] | null;
  // What it says in the bucket's own fields
  fields: ShownField[];
  // When a reminder that was moved goes out
  remindsAt: Date | null;
  // Has a line under it, which the last one needs none of
  line: boolean;
  // Both left out in a bucket that is view only
  onTick?: () => void;
  onEdit?: () => void;
  // What swipes and dragging do, for a screen reader
  onMove?: () => void;
  onDelete?: () => void;
  onUp?: () => void;
  onDown?: () => void;
};

export function ItemRow({
  item,
  color,
  now,
  bucketName,
  inToday,
  others,
  fields,
  remindsAt,
  line,
  onTick,
  onEdit,
  onMove,
  onDelete,
  onUp,
  onDown,
}: ItemRowProps) {
  const styles = useStyles();
  const { background, muted } = useColors();
  const { fontScale } = useWindowDimensions();
  const held = useHeld();
  const fill = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(held.get(), [0, 1], [background, muted]),
  }));
  const completed = item.status === ITEM_STATUS.completed;
  const compact = useItemSize() === "compact";
  const deadline =
    item.deadline && !completed ? itemDeadline(item.deadline, item.deadlineTimezone) : null;
  const due = deadline && dueLabel(deadline, item.status, now);
  const dueText =
    due && (compact ? compactDue : roomyDue)(due, { allDay: deadline.allDay, inToday });
  const tone = TONE_COLOR[due?.tone ?? "later"];
  const rings = item.urgent && due && due.tone !== "closed";
  const recurring = parseRecurring(item.recurring);
  const repeat =
    !completed && recurring?.enabled ? (compact ? "↺" : `↺ ${repeatLabel(recurring)}`) : null;
  const about = [due && repeat, due && bucketName, others?.length === 0 && FOR_NO_ONE].filter(
    (part) => !!part
  );
  const notes = item.description?.split("\n").find((line) => line.trim());

  const dueLine = (dueText || rings || about.length > 0) && (
    <View style={styles.due}>
      {rings && (
        <View accessibilityLabel="urgent" style={styles.alarm}>
          <Text size="small">{EMPTY_LINE}</Text>
          <RingingAlarm color={tone} height={ALARM_HEIGHT * fontScale} />
        </View>
      )}
      <Text size="small" color={tone} style={styles.dueText}>
        {dueText}
        {about.length > 0 && (
          <Text size="small" color="mutedForeground">
            {dueText && " · "}
            {about.join(" · ")}
          </Text>
        )}
      </Text>
    </View>
  );

  const actions = [
    { name: "move", label: "move to another time", run: onMove },
    { name: "up", label: "move up", run: onUp },
    { name: "down", label: "move down", run: onDown },
    { name: "delete", label: "delete", run: onDelete },
  ].filter(({ run }) => run);

  return (
    <Animated.View style={fill}>
      <View style={[styles.row, isClosedStatus(item.status) && styles.closed]}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={item.title}
          accessibilityState={{ checked: completed, disabled: !onTick }}
          disabled={!onTick}
          onPress={onTick}
          style={({ pressed }) => [
            styles.tick,
            compact && styles.compactTick,
            pressed && styles.pressed,
          ]}
        >
          <TickMark checked={completed} color={color} />
        </Pressable>
        <Pressable
          accessible
          accessibilityRole={onEdit && "button"}
          accessibilityHint={onEdit && "opens it to edit"}
          accessibilityActions={actions.map(({ name, label }) => ({ name, label }))}
          onAccessibilityAction={({ nativeEvent }) =>
            actions.find(({ name }) => name === nativeEvent.actionName)?.run?.()
          }
          disabled={!onEdit}
          onPress={onEdit}
          style={({ pressed }) => [
            styles.item,
            compact && styles.compactItem,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.text}>
            <View style={compact && styles.first}>
              <Text style={compact && styles.title}>{item.title}</Text>
              {compact && dueLine}
            </View>
            {!compact && notes && (
              <Text size="small" color="mutedForeground" numberOfLines={1}>
                {notes}
              </Text>
            )}
            {!compact && dueLine}
            {!compact && fields.length > 0 && (
              <Text size="small" color="mutedForeground" numberOfLines={1}>
                {fields.map(({ name, value }, index) => (
                  <Text key={index} size="small" color="mutedForeground">
                    {index > 0 && " · "}
                    {name} <Text size="small">{value}</Text>
                  </Text>
                ))}
              </Text>
            )}
            {remindsAt && (
              <Text size="small" color="mutedForeground">
                snoozed until {remindText(remindsAt, now)}
              </Text>
            )}
          </View>
          {others && others.length > 0 && <Faces people={others} />}
        </Pressable>
      </View>
      <View style={[styles.line, !line && styles.hidden]} />
    </Animated.View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    // Shrinks too: when only the title does, it counts as having no width and nothing wraps
    due: { flexShrink: 1, flexDirection: "row", gap: 4 },
    dueText: { flexShrink: 1 },
    alarm: { flexDirection: "row", alignItems: "center" },
    row: {
      flexDirection: "row",
      paddingRight: SPACE.medium,
    },
    // Starts where the title does. A held row has the same color, so there it can't be seen
    line: { height: 1, marginLeft: TICK_WIDTH, backgroundColor: colors.muted },
    // Keeps its room, so a row is as tall in the last place as in any other
    hidden: { opacity: 0 },
    closed: { opacity: 0.5 },
    pressed: { opacity: 0.6 },
    // Lines the box up with the first line of the title inside a full-size target
    tick: {
      width: TICK_WIDTH,
      minHeight: CONTROL_HEIGHT,
      paddingTop: 13,
      paddingLeft: SPACE.medium,
    },
    item: {
      flex: 1,
      flexDirection: "row",
      alignItems: "flex-start",
      gap: SPACE.small,
      paddingVertical: 14,
    },
    text: { flex: 1, gap: 2 },
    // The date goes under a title that leaves it no room
    first: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "baseline",
      columnGap: 12,
      rowGap: 2,
    },
    title: { flexGrow: 1, flexShrink: 1 },
    compactTick: { minHeight: COMPACT_HEIGHT, paddingTop: 10 },
    compactItem: { minHeight: COMPACT_HEIGHT, paddingVertical: 11 },
  })
);
