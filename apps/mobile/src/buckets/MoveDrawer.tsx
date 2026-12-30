import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SyncedItem } from "@heycapy/core/items/list";
import { browserTimezone } from "@heycapy/core/time/editor";
import { Button } from "@/components/Button";
import { Group } from "@/components/Group";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import type { PickerMode } from "@/item-form/Picker";
import { dayAfter, todayIn, type When } from "@/item-form/when";
import { WhenPicker } from "@/item-form/WhenPicker";
import { SPACE } from "@/theme/constants";
import { dayToKeep, dueOf, isOver, momentName, moveChoices } from "./move";

type MoveDrawerProps = { item: SyncedItem; onMove: (when: When) => void };

const MISSING: Record<PickerMode, string> = { date: "pick a day", time: "pick a time" };

export function MoveDrawer({ item, onMove }: MoveDrawerProps) {
  const { bottom } = useSafeAreaInsets();
  const [now] = useState(() => new Date());
  const [mode, setMode] = useState<PickerMode | null>(null);
  const [picked, setPicked] = useState<When | null>(null);
  const zone = browserTimezone();
  const due = dueOf(item);
  // Android's calendar and clock are dialogs with their own ok, the iPhone's sit in the drawer
  const inDrawer = mode !== null && Platform.OS === "ios";
  const start = mode === "time" ? dayToKeep(due, zone, now) : due;

  function open(next: PickerMode | null) {
    setPicked(null);
    setMode(next);
  }

  return (
    // The drawer takes its height from this view, so it has to stay a real one
    <View collapsable={false} style={[styles.drawer, { paddingBottom: bottom + SPACE.medium }]}>
      <Text numberOfLines={1} accessibilityRole="header" style={styles.title}>
        move “{item.title}” to
      </Text>
      {!inDrawer && (
        <Group>
          {moveChoices(due, zone, now).map(({ icon, label, detail, when }) => (
            <MoveRow
              key={label}
              icon={icon}
              label={label}
              detail={detail}
              onPress={() => onMove(when)}
            />
          ))}
          <MoveRow icon="calendar" label="another day…" onPress={() => open("date")} />
          <MoveRow icon="clock" label="another time…" onPress={() => open("time")} />
        </Group>
      )}
      {mode && (
        <WhenPicker
          key={mode}
          mode={mode}
          value={picked ?? start}
          zone={zone}
          time="optional"
          firstDay={dayAfter(todayIn(now, zone), 1)}
          onChange={inDrawer ? setPicked : onMove}
          onClose={() => open(null)}
        />
      )}
      {inDrawer && <MoveButton mode={mode} picked={picked} zone={zone} now={now} onMove={onMove} />}
      {inDrawer && (
        <View style={styles.back}>
          <TextButton label="back" tone="quiet" onPress={() => open(null)} />
        </View>
      )}
    </View>
  );
}

type MoveButtonProps = {
  mode: PickerMode;
  picked: When | null;
  zone: string;
  now: Date;
  onMove: (when: When) => void;
};

function MoveButton({ mode, picked, zone, now, onMove }: MoveButtonProps) {
  if (picked === null) return <Button label={MISSING[mode]} disabled onPress={() => {}} />;
  const name = momentName(picked, zone, now);
  const over = isOver(picked, zone, now);
  return (
    <Button
      label={over ? `${name} has already passed` : `move to ${name}`}
      disabled={over}
      onPress={() => onMove(picked)}
    />
  );
}

type MoveRowProps = { icon: IconName; label: string; detail?: string; onPress: () => void };

const MoveRow = ({ icon, label, detail, onPress }: MoveRowProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={detail ? `${label}, ${detail}` : label}
    onPress={onPress}
    style={({ pressed }) => [styles.row, pressed && styles.pressed]}
  >
    <Icon name={icon} color="mutedForeground" />
    <Text style={styles.label}>{label}</Text>
    {detail && <Text color="mutedForeground">{detail}</Text>}
  </Pressable>
);

const styles = StyleSheet.create({
  drawer: { gap: SPACE.medium, paddingHorizontal: SPACE.medium, paddingTop: SPACE.large + 4 },
  back: { alignItems: "flex-start" },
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
