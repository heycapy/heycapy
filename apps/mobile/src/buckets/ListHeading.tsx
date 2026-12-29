import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { ToolButton } from "@/components/ToolButton";
import { useLookParts } from "@/looks/LookProvider";
import { offlineLabel, offlineNote } from "@/sync/constants";
import { useSync } from "@/sync/SyncProvider";
import { SPACE, TOOL_PADDING } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";

type ListHeadingProps = { title: string; open: number; late: number; onSettings?: () => void };

export function ListHeading({ title, open, late, onSettings }: ListHeadingProps) {
  const styles = useStyles();
  const { heading, radius } = useLookParts();
  const { snapshot, status } = useSync();
  const offline = status === "retry";
  const waiting = snapshot?.queue.length ?? 0;
  const [explained, setExplained] = useState(false);
  if (explained && !offline) setExplained(false);
  return (
    <>
      <View style={styles.heading}>
        <View style={styles.text}>
          <Text accessibilityRole="header" numberOfLines={1} style={heading}>
            {title}
          </Text>
          <Text size="small" color="mutedForeground">
            {open} open
            {late > 0 && (
              <Text size="small" color="destructive">
                {` · ${late} late`}
              </Text>
            )}
          </Text>
        </View>
        <View style={styles.tools}>
          {offline && (
            <ToolButton
              icon="cloud-off"
              label={offlineLabel(waiting)}
              text={waiting > 0 ? String(waiting) : undefined}
              open={explained}
              onPress={() => setExplained(!explained)}
            />
          )}
          {onSettings && (
            <ToolButton icon="more" label={`settings of ${title}`} onPress={onSettings} />
          )}
        </View>
      </View>
      {explained && (
        <View style={[styles.note, { borderRadius: radius }]}>
          <Text accessibilityLiveRegion="polite" size="small">
            {offlineNote(waiting)}
          </Text>
        </View>
      )}
    </>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    heading: {
      flexDirection: "row",
      gap: SPACE.small,
      paddingHorizontal: SPACE.medium + 4,
      paddingTop: SPACE.medium,
      paddingBottom: SPACE.small,
    },
    text: { flex: 1, gap: 2 },
    // The icons have room around them, this lines the last one up with the list's edge
    tools: { flexDirection: "row", marginRight: -TOOL_PADDING },
    note: {
      marginHorizontal: SPACE.medium,
      marginBottom: SPACE.small,
      paddingHorizontal: 14,
      paddingVertical: 12,
      backgroundColor: colors.card,
    },
  })
);
