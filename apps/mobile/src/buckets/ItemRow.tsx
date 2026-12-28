import { Pressable, StyleSheet, View } from "react-native";
import { ITEM_STATUS } from "@heycapy/core/items/constants";
import { dueLabel, type DueTone } from "@heycapy/core/items/due-label";
import type { SyncedItem } from "@heycapy/core/items/list";
import { parseRecurring } from "@heycapy/core/items/occurrence";
import { repeatLabel } from "@heycapy/core/items/repeat-label";
import { isClosedStatus } from "@heycapy/core/items/status";
import { itemDeadline } from "@heycapy/core/time/editor";
import { Text } from "@/components/Text";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { remindText } from "./later";
import { TickMark } from "./TickMark";

const TONE_COLOR: Record<DueTone, keyof typeof COLORS> = {
  late: "destructive",
  today: "primary",
  near: "primary",
  later: "mutedForeground",
  closed: "mutedForeground",
};

type ItemRowProps = {
  item: SyncedItem;
  color: string;
  now: Date;
  // Shown in a list of more than one bucket
  bucketName?: string;
  // When a reminder that was moved goes out
  remindsAt: Date | null;
  // Both left out in a bucket that is view only
  onTick?: () => void;
  onEdit?: () => void;
  // The swipe's buttons, for a screen reader
  actions: { name: string; label: string; onPick: () => void }[];
};

export function ItemRow({
  item,
  color,
  now,
  bucketName,
  remindsAt,
  onTick,
  onEdit,
  actions,
}: ItemRowProps) {
  const completed = item.status === ITEM_STATUS.completed;
  const due =
    item.deadline && !completed
      ? dueLabel(itemDeadline(item.deadline, item.deadlineTimezone), item.status, now)
      : null;
  const dueText =
    due && (due.tone === "today" ? `today, ${due.full}` : `${due.state} · ${due.short}`);
  const recurring = parseRecurring(item.recurring);
  const repeat = !completed && recurring?.enabled ? `↺ ${repeatLabel(recurring)}` : null;
  const notes = item.description?.split("\n").find((line) => line.trim());

  return (
    <View style={[styles.row, isClosedStatus(item.status) && styles.closed]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={item.title}
        accessibilityState={{ checked: completed, disabled: !onTick }}
        disabled={!onTick}
        onPress={onTick}
        style={({ pressed }) => [styles.tick, pressed && styles.pressed]}
      >
        <TickMark checked={completed} color={color} />
      </Pressable>
      <Pressable
        accessible
        accessibilityRole={onEdit && "button"}
        accessibilityHint={onEdit && "opens it to edit"}
        accessibilityActions={actions.map(({ name, label }) => ({ name, label }))}
        onAccessibilityAction={({ nativeEvent }) =>
          actions.find(({ name }) => name === nativeEvent.actionName)?.onPick()
        }
        disabled={!onEdit}
        onPress={onEdit}
        style={({ pressed }) => [styles.text, pressed && styles.pressed]}
      >
        <Text>{item.title}</Text>
        {notes && (
          <Text size="small" color="mutedForeground" numberOfLines={1}>
            {notes}
          </Text>
        )}
        {due && (
          <Text size="small" color={TONE_COLOR[due.tone]}>
            {dueText}
            {(repeat || bucketName) && (
              <Text size="small" color="mutedForeground">
                {repeat && ` · ${repeat}`}
                {bucketName && ` · ${bucketName}`}
              </Text>
            )}
          </Text>
        )}
        {remindsAt && (
          <Text size="small" color="mutedForeground">
            reminds {remindText(remindsAt, now)}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    paddingRight: SPACE.medium,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.card,
  },
  closed: { opacity: 0.5 },
  pressed: { opacity: 0.6 },
  // Lines the box up with the first line of the title inside a full-size target
  tick: {
    width: 56,
    minHeight: CONTROL_HEIGHT,
    paddingTop: 13,
    paddingLeft: SPACE.medium,
  },
  text: { flex: 1, gap: 2, paddingVertical: 14 },
});
