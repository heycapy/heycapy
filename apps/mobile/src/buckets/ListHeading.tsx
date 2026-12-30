import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { ToolButton } from "@/components/ToolButton";
import { useLookParts } from "@/looks/LookProvider";
import { offlineLabel, offlineNote } from "@/sync/constants";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { HomeTools } from "./HomeTools";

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
      <HomeTools>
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
      </HomeTools>
      <View style={styles.heading}>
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
      gap: 2,
      paddingHorizontal: SPACE.medium + 4,
      paddingBottom: SPACE.small,
    },
    note: {
      marginHorizontal: SPACE.medium,
      marginBottom: SPACE.small,
      paddingHorizontal: 14,
      paddingVertical: 12,
      backgroundColor: colors.card,
    },
  })
);
