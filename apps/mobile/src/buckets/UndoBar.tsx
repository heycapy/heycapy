import type { PropsWithChildren } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { SPACE, TOP_BUTTON_SIZE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { useItemActions } from "./ItemActionsProvider";
import { SwipeAway } from "./SwipeAway";
import type { Notice } from "./undo-store";

// `hint` is shown while there is nothing to undo
export function UndoBar({ hint }: { hint?: string }) {
  const styles = useStyles();
  const { notice, undo, dismiss } = useItemActions();
  const { barRadius } = useLookParts();
  if (!notice) {
    if (!hint) return null;
    return (
      <Place>
        <View accessibilityLiveRegion="polite" style={[styles.bar, { borderRadius: barRadius }]}>
          <Text size="small" style={styles.title}>
            {hint}
          </Text>
        </View>
      </Place>
    );
  }
  // A repeating item makes its next date when ticked, so reopening it would leave two
  const canUndo = notice.kind !== "done" || !notice.item.recurring;

  return (
    <Place>
      <SwipeAway
        key={notice.kind === "bucket" ? notice.bucket.id : notice.item.id}
        style={[styles.bar, { borderRadius: barRadius }]}
        onAway={() => void dismiss(notice)}
      >
        <Text size="small" numberOfLines={1} style={styles.title}>
          {noticeText(notice)}
        </Text>
        {canUndo && (
          <Pressable
            accessibilityRole="button"
            onPress={() => void undo()}
            style={({ pressed }) => [styles.undo, pressed && styles.pressed]}
          >
            <Text size="small" strong color="primarySoftForeground">
              undo
            </Text>
          </Pressable>
        )}
      </SwipeAway>
    </Place>
  );
}

// As wide as its words, in the middle above the bottom bar
function Place({ children }: PropsWithChildren) {
  const styles = useStyles();
  return (
    <View pointerEvents="box-none" style={styles.place}>
      {children}
    </View>
  );
}

function noticeText(notice: Notice): string {
  if (notice.kind === "bucket") return `${notice.how} “${notice.bucket.name}”`;
  const { kind, to, item } = notice;
  return `${kind}${to ? ` to ${to}` : ""} “${item.title}”`;
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    place: {
      position: "absolute",
      left: SPACE.medium,
      right: SPACE.medium,
      bottom: SPACE.small,
      alignItems: "center",
    },
    bar: {
      maxWidth: "100%",
      minHeight: TOP_BUTTON_SIZE,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: SPACE.medium,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    title: { flexShrink: 1 },
    undo: {
      minHeight: TOP_BUTTON_SIZE,
      justifyContent: "center",
      paddingHorizontal: SPACE.medium,
      marginRight: -SPACE.medium,
    },
    pressed: { opacity: 0.6 },
  })
);
