import { createContext, use, useEffect, type PropsWithChildren, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useFrameCallback,
  useScrollOffset,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { themedStyles } from "@/theme/themed-styles";
import { tapFeedback } from "./haptics";
import { Icon } from "./Icon";

const ROW_HEIGHT = 56;
const HANDLE_WIDTH = 44;
// Less than the page needs to start scrolling
const START = 3;
const SLIDE = { duration: 150 };
// Holding a row this close to an end of the page scrolls it, by this much every frame
const EDGE = 40;
const SCROLL_STEP = 7;

type Scroll = {
  offset: SharedValue<number>;
  height: SharedValue<number>;
  step: SharedValue<number>;
};
const ScrollContext = createContext<Scroll | null>(null);

// For more rows than fit: only the rows go in it, so it knows where on the screen each one is
export function ReorderScroll({
  bottom,
  style,
  children,
}: PropsWithChildren<{ bottom: number; style?: StyleProp<ViewStyle> }>) {
  const page = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(page);
  const height = useSharedValue(0);
  const content = useSharedValue(0);
  const step = useSharedValue(0);

  useFrameCallback(() => {
    if (step.get() === 0) return;
    const end = Math.max(0, content.get() - height.get());
    const next = Math.min(Math.max(offset.get() + step.get(), 0), end);
    if (next !== offset.get()) scrollTo(page, 0, next, false);
  });

  return (
    <Animated.ScrollView
      ref={page}
      nestedScrollEnabled
      style={style}
      contentContainerStyle={{ paddingBottom: bottom }}
      onLayout={({ nativeEvent }) => height.set(nativeEvent.layout.height)}
      onContentSizeChange={(_, tall) => content.set(tall)}
    >
      <ScrollContext value={{ offset, height, step }}>{children}</ScrollContext>
    </Animated.ScrollView>
  );
}

type ReorderProps<Id extends string> = {
  // Always in the same order, their places are in `order`
  ids: readonly Id[];
  order: readonly Id[];
  labelOf: (id: Id) => string;
  renderRow: (id: Id) => ReactNode;
  // Also while a row is still being dragged
  onMove: (id: Id, to: number) => void;
  onDrop?: (id: Id) => void;
};

// Rows to drag into another order by the handle in front of them
export function Reorder<Id extends string>({
  ids,
  order,
  labelOf,
  renderRow,
  onMove,
  onDrop,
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
          onDrop={() => onDrop?.(id)}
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
  onDrop: () => void;
  children: ReactNode;
};

function Row({ label, place, count, onMove, onDrop, children }: RowProps) {
  const styles = useStyles();
  const y = useSharedValue(place * ROW_HEIGHT);
  const from = useSharedValue(0);
  const at = useSharedValue(place);
  const start = useSharedValue(place);
  const held = useSharedValue(false);
  const finger = useSharedValue(0);
  const still = useSharedValue(0);
  const scroll = use(ScrollContext);
  const offset = scroll?.offset ?? still;

  useEffect(() => {
    if (!held.get()) y.set(withTiming(place * ROW_HEIGHT, SLIDE));
  }, [place, held, y]);

  // Where the finger is, also while the page moves under it
  function follow() {
    "worklet";
    const next = Math.min(
      Math.max(from.get() + finger.get() + offset.get(), 0),
      (count - 1) * ROW_HEIGHT
    );
    y.set(next);
    const to = Math.round(next / ROW_HEIGHT);
    if (to === at.get()) return;
    at.set(to);
    scheduleOnRN(onMove, to);
  }

  useAnimatedReaction(
    () => offset.get(),
    () => {
      if (held.get()) follow();
    }
  );

  const drag = usePanGesture({
    activeOffsetY: [-START, START],
    onActivate: () => {
      "worklet";
      held.set(true);
      from.set(y.get() - offset.get());
      finger.set(0);
      at.set(place);
      start.set(place);
    },
    onUpdate: ({ translationY }) => {
      "worklet";
      finger.set(translationY);
      follow();
      if (!scroll) return;
      const top = from.get() + translationY;
      const low = top + ROW_HEIGHT > scroll.height.get() - EDGE;
      scroll.step.set(top < EDGE ? -SCROLL_STEP : low ? SCROLL_STEP : 0);
    },
    onDeactivate: () => {
      "worklet";
      held.set(false);
      scroll?.step.set(0);
      y.set(withTiming(at.get() * ROW_HEIGHT, SLIDE));
      if (at.get() !== start.get()) scheduleOnRN(onDrop);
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
          onAccessibilityAction={({ nativeEvent }) => {
            onMove(nativeEvent.actionName === "up" ? place - 1 : place + 1);
            onDrop();
          }}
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
