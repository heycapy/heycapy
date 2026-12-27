import { StyleSheet, View } from "react-native";
import { ITEM_STATUS } from "@heycapy/core/items/constants";
import { dueLabel, type DueTone } from "@heycapy/core/items/due-label";
import type { SyncedItem } from "@heycapy/core/items/list";
import { isClosedStatus } from "@heycapy/core/items/status";
import { itemDeadline } from "@heycapy/core/time/editor";
import { Text } from "@/components/Text";
import type { COLORS } from "@/theme/constants";
import { SPACE } from "@/theme/constants";
import { TickMark } from "./TickMark";

const TONE_COLOR: Record<DueTone, keyof typeof COLORS> = {
  late: "destructive",
  today: "primary",
  near: "primary",
  later: "mutedForeground",
  closed: "mutedForeground",
};

type ItemRowProps = { item: SyncedItem; color: string; now: Date };

export function ItemRow({ item, color, now }: ItemRowProps) {
  const completed = item.status === ITEM_STATUS.completed;
  const due =
    item.deadline && !completed
      ? dueLabel(itemDeadline(item.deadline, item.deadlineTimezone), item.status, now)
      : null;
  const dueText =
    due && (due.tone === "today" ? `today, ${due.full}` : `${due.state} · ${due.short}`);
  const notes = item.description?.split("\n").find((line) => line.trim());

  return (
    <View
      accessible
      accessibilityLabel={[completed && "done", item.title, dueText, notes]
        .filter(Boolean)
        .join(", ")}
      style={[styles.row, isClosedStatus(item.status) && styles.closed]}
    >
      <View style={styles.tick}>
        <TickMark checked={completed} color={color} />
      </View>
      <View style={styles.text}>
        <Text>{item.title}</Text>
        {notes && (
          <Text size="small" color="mutedForeground" numberOfLines={1}>
            {notes}
          </Text>
        )}
        {due && (
          <Text size="small" color={TONE_COLOR[due.tone]}>
            {dueText}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: SPACE.medium,
    paddingVertical: 12,
  },
  closed: { opacity: 0.5 },
  tick: { height: 22, justifyContent: "center" },
  text: { flex: 1, gap: 2 },
});
