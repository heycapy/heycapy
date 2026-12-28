import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { themedStyles } from "@/theme/themed-styles";
import { tapFeedback } from "./haptics";
import { Icon } from "./Icon";

const ROW_HEIGHT = 56;
const HANDLE_WIDTH = 44;
// Less than the page needs to start scrolling
const START = 3;
const SLIDE = { duration: 150 };

type ReorderProps<Id extends string> = {
  // Always in the same order, their places are in `order`
  ids: readonly Id[];
  order: readonly Id[];
  labelOf: (id: Id) => string;
  renderRow: (id: Id) => ReactNode;
  // Also while a row is still being dragged
  onMove: (id: Id, to: number) => void;
};

// Rows to drag into another order by the handle in front of them
export function Reorder<Id extends string>({
  ids,
  order,
  labelOf,
  renderRow,
  onMove,
}: ReorderProps<Id>) {
  return (
    <View style={{ height: ids.length * ROW_HEIGHT }}>
      {ids.map((id) => (
        <Row
          key={id}
          label={labelOf(id)}
          place={order.indexOf(id)}
          count={ids.length}
          onMove={(to) => {
            tapFeedback();
            onMove(id, to);
          }}
        >
          {renderRow(id)}
        </Row>
      ))}
    </View>
  );
}

type RowProps = {
  label: string;
  place: number;
  count: number;
  onMove: (to: number) => void;
  children: ReactNode;
};

function Row({ label, place, count, onMove, children }: RowProps) {
  const styles = useStyles();
  const y = useSharedValue(place * ROW_HEIGHT);
  const from = useSharedValue(0);
  const at = useSharedValue(place);
  const held = useSharedValue(false);

  useEffect(() => {
    if (!held.get()) y.set(withTiming(place * ROW_HEIGHT, SLIDE));
  }, [place, held, y]);

  const drag = usePanGesture({
    activeOffsetY: [-START, START],
    onActivate: () => {
      "worklet";
      held.set(true);
      from.set(y.get());
      at.set(place);
    },
    onUpdate: ({ translationY }) => {
      "worklet";
      const next = Math.min(Math.max(from.get() + translationY, 0), (count - 1) * ROW_HEIGHT);
      y.set(next);
      const to = Math.round(next / ROW_HEIGHT);
      if (to === at.get()) return;
      at.set(to);
      scheduleOnRN(onMove, to);
    },
    onDeactivate: () => {
      "worklet";
      held.set(false);
      y.set(withTiming(at.get() * ROW_HEIGHT, SLIDE));
    },
  });

  const moved = useAnimatedStyle(() => ({
    transform: [{ translateY: y.get() }],
    zIndex: held.get() ? 1 : 0,
    opacity: held.get() ? 0.85 : 1,
  }));

  const actions = [
    ...(place > 0 ? [{ name: "up", label: "move up" }] : []),
    ...(place < count - 1 ? [{ name: "down", label: "move down" }] : []),
  ];

  return (
    <Animated.View style={[styles.row, moved]}>
      <GestureDetector gesture={drag}>
        <View
          accessible
          accessibilityLabel={`move ${label}`}
          accessibilityValue={{ text: `${place + 1} of ${count}` }}
          accessibilityActions={actions}
          onAccessibilityAction={({ nativeEvent }) =>
            onMove(nativeEvent.actionName === "up" ? place - 1 : place + 1)
          }
          style={styles.handle}
        >
          <Icon name="grip" color="mutedForeground" size={20} />
        </View>
      </GestureDetector>
      <View style={styles.content}>{children}</View>
    </Animated.View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    row: {
      position: "absolute",
      left: 0,
      right: 0,
      height: ROW_HEIGHT,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.muted,
    },
    // Its icon has room around it, this lines it up with the page's edge
    handle: {
      width: HANDLE_WIDTH,
      height: ROW_HEIGHT,
      marginLeft: -12,
      alignItems: "center",
      justifyContent: "center",
    },
    content: { flex: 1 },
  })
);
