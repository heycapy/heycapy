import { createContext, use, useEffect, useRef, useState, type ReactElement } from "react";
import { FlatList, type FlatListProps, type ViewProps } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Easing,
  measure,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useScrollOffset,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { landing, shifted } from "./drag";
import { tapFeedback } from "./haptics";

const HOLD_MS = 300;
const SLIDE = { duration: 150 };
// Starts right away and slows down into place
const DROP = { duration: 200, easing: Easing.out(Easing.cubic) };
const LIFTED = 0.03;
// A finger this close to an end of the list scrolls it, by this much every frame
const EDGE = 72;
const SCROLL_STEP = 7;
// Holding still near an end doesn't scroll yet
const MOVED = 10;

// `round` goes up with every drop, so a drag from before it says nothing about the rows now
type Drag = { round: number; from: number; to: number; height: number; released: boolean };

type Dragging = {
  round: number;
  // How often the row there was given another place by a drop
  turnOf: (index: number) => number;
  enabled: boolean;
  drag: SharedValue<Drag | null>;
  y: SharedValue<number>;
  // From 0 for in the list to 1 for picked up
  lift: SharedValue<number>;
  measured: (index: number, height: number) => void;
  onStart: (index: number) => void;
  onMove: (index: number, translationY: number, absoluteY: number) => void;
  onEnd: (index: number) => void;
  onGone: (index: number, round: number) => void;
};
const DraggingContext = createContext<Dragging | null>(null);
const HeldContext = createContext<SharedValue<number> | null>(null);

// How far the row this is in is picked up, from 0 to 1
export function useHeld(): SharedValue<number> {
  const value = use(HeldContext);
  if (!value) throw new Error("useHeld needs a row of a DragList around it");
  return value;
}

const List = Animated.createAnimatedComponent(FlatList);

// What a list gives the view around a row
type CellProps = Pick<ViewProps, "style" | "children" | "onLayout"> & {
  index: number;
  onFocusCapture?: ViewProps["onFocus"];
};

type DragListProps<T> = Omit<
  FlatListProps<T>,
  "data" | "renderItem" | "keyExtractor" | "CellRendererComponent" | "onLayout"
> & {
  data: T[];
  keyOf: (item: T) => string;
  renderRow: (item: T, index: number) => ReactElement;
  // Left out for a list that keeps its order
  onDrop?: (id: string, to: number) => void;
  // A row was held in a list that keeps its order
  onHold?: () => void;
  // Told how far the list is scrolled
  scrolled?: SharedValue<number>;
};

// A list whose rows, of any height, are held and dragged into another order
export function DragList<T>({
  data,
  keyOf,
  renderRow,
  onDrop,
  onHold,
  scrolled,
  ...list
}: DragListProps<T>) {
  const page = useAnimatedRef<FlatList>();
  const offset = useScrollOffset(page);
  // What was there when a row was picked up: a sync must not move the rows under a finger
  const [held, setHeld] = useState<T[]>();
  const [round, setRound] = useState(0);
  const [turns, setTurns] = useState<Record<string, number>>({});
  const latestRound = useRef(0);
  const shown = held ?? data;
  const ids = shown.map(keyOf);

  const heights = useSharedValue<Record<string, number>>({});
  const drag = useSharedValue<Drag | null>(null);
  const y = useSharedValue(0);
  const lift = useSharedValue(0);
  const finger = useSharedValue(0);
  const startOffset = useSharedValue(0);
  const top = useSharedValue(0);
  const height = useSharedValue(0);
  const content = useSharedValue(0);
  const step = useSharedValue(0);

  useFrameCallback(() => {
    if (step.get() === 0) return;
    const end = Math.max(0, content.get() - height.get());
    const next = Math.min(Math.max(offset.get() + step.get(), 0), end);
    if (next !== offset.get()) scrollTo(page, 0, next, false);
  });

  function land() {
    "worklet";
    const now = drag.get();
    if (!now) return { to: 0, shift: 0 };
    const known = heights.get();
    const moved = finger.get() + offset.get() - startOffset.get();
    return landing(
      ids.map((id) => known[id]),
      now.from,
      moved
    );
  }

  // Where the finger is, also while the list moves under it
  function follow() {
    "worklet";
    const now = drag.get();
    if (!now || now.round !== round || now.released) return;
    y.set(finger.get() + offset.get() - startOffset.get());
    const { to } = land();
    if (to !== now.to) drag.set({ ...now, to });
  }

  useAnimatedReaction(() => offset.get(), follow);
  useAnimatedReaction(
    () => offset.get(),
    (now) => scrolled?.set(now)
  );

  const holds = (index: number) => {
    "worklet";
    const now = drag.get();
    return now?.round === round && now.from === index && !now.released;
  };

  function refused() {
    tapFeedback();
    onHold?.();
  }

  function picked() {
    tapFeedback();
    setHeld(shown);
  }

  function dropped(from: number, to: number) {
    latestRound.current = round + 1;
    setRound(round + 1);
    setHeld(undefined);
    if (from === to) return;
    const moved = shifted(ids, from, to);
    setTurns((now) => ({
      ...now,
      ...Object.fromEntries(moved.map((id) => [id, (now[id] ?? 0) + 1])),
    }));
    onDrop?.(ids[from], to);
  }

  const movable = !!onDrop;
  const dragging: Dragging = {
    round,
    turnOf: (index) => turns[ids[index]] ?? 0,
    enabled: !!onDrop || !!onHold,
    drag,
    y,
    lift,
    measured: (index, tall) => {
      const id = ids[index];
      heights.modify((known) => {
        "worklet";
        known[id] = tall;
        return known;
      });
    },
    onStart: (index) => {
      "worklet";
      if (!movable) {
        scheduleOnRN(refused);
        return;
      }
      const tall = heights.get()[ids[index]];
      if (drag.get()?.round === round || tall === undefined) return;
      const box = measure(page);
      top.set(box?.pageY ?? 0);
      height.set(box?.height ?? 0);
      startOffset.set(offset.get());
      finger.set(0);
      y.set(0);
      lift.set(0);
      lift.set(withTiming(1, SLIDE));
      drag.set({ round, from: index, to: index, height: tall, released: false });
      scheduleOnRN(picked);
    },
    onMove: (index, translationY, absoluteY) => {
      "worklet";
      if (!holds(index)) return;
      finger.set(translationY);
      follow();
      const at = absoluteY - top.get();
      if (Math.abs(translationY) < MOVED) step.set(0);
      else step.set(at < EDGE ? -SCROLL_STEP : at > height.get() - EDGE ? SCROLL_STEP : 0);
    },
    onEnd: (index) => {
      "worklet";
      const now = drag.get();
      if (!now || !holds(index)) return;
      step.set(0);
      const { to, shift } = land();
      drag.set({ ...now, to, released: true });
      lift.set(withTiming(0, DROP));
      y.set(withTiming(shift, DROP, () => scheduleOnRN(dropped, index, to)));
    },
    // Scrolled so far away that its row is no longer drawn: it stays where it was
    onGone: (index, from) => {
      const now = drag.get();
      if (latestRound.current !== from || now?.round !== from || now.from !== index) return;
      step.set(0);
      dropped(index, index);
    },
  };

  return (
    <DraggingContext value={dragging}>
      <List
        {...(list as FlatListProps<unknown>)}
        ref={page}
        data={shown}
        extraData={round}
        keyExtractor={(item) => keyOf(item as T)}
        renderItem={({ item, index }) => renderRow(item as T, index)}
        CellRendererComponent={Cell}
        // The held row is drawn far from its place, Android would take it for off the screen
        removeClippedSubviews={false}
        onContentSizeChange={(_, tall) => content.set(tall)}
      />
    </DraggingContext>
  );
}

function Cell(props: CellProps) {
  const dragging = use(DraggingContext);
  if (!dragging) throw new Error("a dragged row needs a DragList around it");
  // New once a drop moved it: its place comes with the new order in one go, without a flicker.
  // The others stay, as making every row again shows as a hitch
  return <MovingCell key={dragging.turnOf(props.index)} {...props} dragging={dragging} />;
}

function MovingCell({
  index,
  style,
  children,
  onLayout,
  onFocusCapture,
  dragging,
}: CellProps & { dragging: Dragging }) {
  const { round, enabled, drag, y, lift, measured, onStart, onMove, onEnd, onGone } = dragging;

  const gone = useRef(() => onGone(index, round));
  useEffect(() => {
    gone.current = () => onGone(index, round);
  });
  useEffect(() => () => gone.current(), []);

  const hold = usePanGesture({
    enabled,
    activateAfterLongPress: HOLD_MS,
    onActivate: () => {
      "worklet";
      onStart(index);
    },
    onUpdate: ({ translationY, absoluteY }) => {
      "worklet";
      onMove(index, translationY, absoluteY);
    },
    onDeactivate: () => {
      "worklet";
      onEnd(index);
    },
  });

  const isHeld = useDerivedValue(() => {
    const now = drag.get();
    return now?.round === round && now.from === index ? lift.get() : 0;
  });

  const moved = useAnimatedStyle(() => {
    const now = drag.get();
    if (now?.round !== round) return { transform: [{ translateY: 0 }, { scale: 1 }], zIndex: 0 };
    const { from, to, height } = now;
    if (index === from) {
      return {
        transform: [{ translateY: y.get() }, { scale: 1 + LIFTED * lift.get() }],
        zIndex: 1,
      };
    }
    const shift = index > from && index <= to ? -height : index < from && index >= to ? height : 0;
    return { transform: [{ translateY: withTiming(shift, SLIDE) }, { scale: 1 }], zIndex: 0 };
  });

  return (
    <GestureDetector gesture={hold}>
      <Animated.View
        style={[style, moved]}
        onLayout={(event) => {
          measured(index, event.nativeEvent.layout.height);
          onLayout?.(event);
        }}
        onFocusCapture={onFocusCapture}
      >
        <HeldContext value={isHeld}>{children}</HeldContext>
      </Animated.View>
    </GestureDetector>
  );
}
