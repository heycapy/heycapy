import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useLookParts } from "@/looks/LookProvider";
import { CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { useItemActions } from "./ItemActionsProvider";
import { SwipeAway } from "./SwipeAway";
import type { Notice } from "./undo-store";

// `hint` is shown while there is nothing to undo
export function UndoBar({ hint }: { hint?: string }) {
  const styles = useStyles();
  const { notice, undo, dismiss } = useItemActions();
  const { radius } = useLookParts();
  if (!notice) {
    if (!hint) return null;
    return (
      <View accessibilityLiveRegion="polite" style={[styles.bar, { borderRadius: radius }]}>
        <Text size="small" style={styles.title}>
          {hint}
        </Text>
      </View>
    );
  }
  // A repeating item makes its next date when ticked, so reopening it would leave two
  const canUndo = notice.kind !== "done" || !notice.item.recurring;

  return (
    <SwipeAway
      key={notice.kind === "bucket" ? notice.bucket.id : notice.item.id}
      style={[styles.bar, { borderRadius: radius }]}
      onAway={() => void dismiss(notice)}
    >
      <Text size="small" numberOfLines={1} style={styles.title}>
        {noticeText(notice)}
      </Text>
      {canUndo && <TextButton label="undo" onPress={() => void undo()} />}
    </SwipeAway>
  );
}

function noticeText(notice: Notice): string {
  if (notice.kind === "bucket") return `${notice.how} “${notice.bucket.name}”`;
  const { kind, to, item } = notice;
  return `${kind}${to ? ` to ${to}` : ""} “${item.title}”`;
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    bar: {
      position: "absolute",
      left: SPACE.medium,
      right: SPACE.medium,
      bottom: SPACE.small,
      minHeight: CONTROL_HEIGHT + SPACE.small,
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.medium,
      paddingLeft: SPACE.medium,
      paddingRight: SPACE.small,
      paddingVertical: 4,
      backgroundColor: colors.muted,
    },
    title: { flex: 1 },
  })
);
