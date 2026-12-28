import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SyncedItem } from "@heycapy/core/items/list";
import { browserTimezone } from "@heycapy/core/time/editor";
import { Button } from "@/components/Button";
import { Group } from "@/components/Group";
import { Text } from "@/components/Text";
import { dayAfter, todayIn, type When } from "@/item-form/when";
import { WhenPicker } from "@/item-form/WhenPicker";
import { SPACE } from "@/theme/constants";
import { dueOf, momentName, moveChoices } from "./move";

type MoveDrawerProps = { item: SyncedItem; onMove: (when: When) => void };

export function MoveDrawer({ item, onMove }: MoveDrawerProps) {
  const { bottom } = useSafeAreaInsets();
  const [now] = useState(() => new Date());
  const [calendar, setCalendar] = useState(false);
  const [picked, setPicked] = useState<When | null>(null);
  const zone = browserTimezone();
  const due = dueOf(item);
  // Android's calendar is a dialog with its own ok, the iPhone's sits in the drawer
  const inDrawer = calendar && Platform.OS === "ios";

  return (
    // The drawer takes its height from this view, so it has to stay a real one
    <View collapsable={false} style={[styles.drawer, { paddingBottom: bottom + SPACE.medium }]}>
      <Text numberOfLines={1} accessibilityRole="header" style={styles.title}>
        move “{item.title}” to
      </Text>
      {!inDrawer && (
        <Group>
          {moveChoices(due, zone, now).map(({ label, detail, when }) => (
            <MoveRow key={label} label={label} detail={detail} onPress={() => onMove(when)} />
          ))}
          <MoveRow label="another day…" onPress={() => setCalendar(true)} />
        </Group>
      )}
      {calendar && (
        <WhenPicker
          mode="date"
          value={picked ?? due}
          zone={zone}
          time="optional"
          firstDay={dayAfter(todayIn(now, zone), 1)}
          onChange={inDrawer ? setPicked : onMove}
          onClose={() => setCalendar(false)}
        />
      )}
      {inDrawer && (
        <Button
          label={picked ? `move to ${momentName(picked, zone, now)}` : "pick a day"}
          disabled={!picked}
          onPress={() => picked && onMove(picked)}
        />
      )}
    </View>
  );
}

type MoveRowProps = { label: string; detail?: string; onPress: () => void };

const MoveRow = ({ label, detail, onPress }: MoveRowProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={detail ? `${label}, ${detail}` : label}
    onPress={onPress}
    style={({ pressed }) => [styles.row, pressed && styles.pressed]}
  >
    <Text style={styles.label}>{label}</Text>
    {detail && <Text color="mutedForeground">{detail}</Text>}
  </Pressable>
);

const styles = StyleSheet.create({
  drawer: { gap: SPACE.medium, paddingHorizontal: SPACE.medium, paddingTop: SPACE.large + 4 },
  title: { paddingHorizontal: SPACE.medium },
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: SPACE.medium,
  },
  label: { flex: 1 },
  pressed: { opacity: 0.6 },
});
