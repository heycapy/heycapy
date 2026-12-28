import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Reorder, ReorderScroll } from "@/components/Reorder";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useLookParts } from "@/looks/LookProvider";
import { SPACE } from "@/theme/constants";
import { useArranging } from "./useArranging";

export type Arrangeable = { id: string; name: string; mark?: ReactNode };

type ArrangeListProps = {
  title: string;
  rows: Arrangeable[];
  // Done once the rows come in the new order, or when it couldn't be saved
  onSave: (order: string[], moved: string) => Promise<void>;
  onClose: () => void;
};

export function ArrangeList({ title, rows, onSave, onClose }: ArrangeListProps) {
  const { bottom } = useSafeAreaInsets();
  const { heading } = useLookParts();
  const { order, onMove, onDrop } = useArranging(
    rows.map((row) => row.id),
    onSave
  );
  const byId = new Map(rows.map((row) => [row.id, row]));
  const nameOf = (id: string) => byId.get(id)?.name ?? "";

  return (
    <View
      // An iPhone's sheet stretches a scroll view over all of itself when no real view is around it
      collapsable={false}
      style={styles.drawer}
    >
      <View style={styles.bar}>
        <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, heading]}>
          {title}
        </Text>
        <TextButton label="done" onPress={onClose} />
      </View>
      <ReorderScroll bottom={bottom + SPACE.large} style={styles.rows}>
        <Reorder
          ids={[...byId.keys()].sort()}
          order={order}
          labelOf={nameOf}
          onMove={onMove}
          onDrop={onDrop}
          renderRow={(id) => (
            <View style={styles.row}>
              {byId.get(id)?.mark}
              <Text numberOfLines={1} style={styles.name}>
                {nameOf(id)}
              </Text>
            </View>
          )}
        />
      </ReorderScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  drawer: { flex: 1, paddingTop: SPACE.large },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.medium,
    paddingHorizontal: SPACE.medium,
    paddingBottom: SPACE.small,
  },
  title: { flex: 1 },
  rows: { flex: 1, paddingHorizontal: SPACE.medium },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { flex: 1 },
});
