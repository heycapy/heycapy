import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { BarButton } from "@/components/BarButton";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { offlineLabel, offlineNote } from "@/sync/constants";
import { useSync } from "@/sync/SyncProvider";
import { SPACE, TOP_BUTTON_SIZE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { HomeTools } from "./HomeTools";
import type { Paper } from "./paper";

type ListHeadingProps = {
  title: string;
  open: number;
  late: number;
  paper: Paper | null;
  onSettings?: () => void;
};

export function ListHeading({ title, open, late, paper, onSettings }: ListHeadingProps) {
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
          <BarButton
            label={offlineLabel(waiting)}
            size={TOP_BUTTON_SIZE}
            open={explained}
            onPress={() => setExplained(!explained)}
            faceStyle={waiting > 0 && styles.counted}
          >
            <Icon name="cloud-off" size={22} color={explained ? "primary" : "foreground"} />
            {waiting > 0 && <Text size="small">{waiting}</Text>}
          </BarButton>
        )}
        {onSettings && (
          <BarButton label={`settings of ${title}`} size={TOP_BUTTON_SIZE} onPress={onSettings}>
            <Icon name="more" size={22} />
          </BarButton>
        )}
      </HomeTools>
      <View style={[styles.heading, paper && { gap: 0, paddingBottom: paper.cell / 2 }]}>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          style={[heading, paper && { lineHeight: 2 * paper.line.lineHeight }]}
        >
          {title}
        </Text>
        <Text size="small" color="mutedForeground" style={paper?.line}>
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
    counted: { gap: 6, paddingHorizontal: 12 },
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
