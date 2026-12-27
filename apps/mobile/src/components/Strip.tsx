import { useEffect, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT } from "@/theme/constants";
import { Text } from "./Text";

export type StripItem = {
  key: string;
  label: string;
  spoken?: string;
  selected: boolean;
  onPress: () => void;
};

type Place = { x: number; width: number };

// One line of choices that slides sideways and keeps the selected one in sight
export function Strip({ label, items }: { label: string; items: StripItem[] }) {
  const { radius } = useLookParts();
  const scroller = useRef<ScrollViewInstance>(null);
  const places = useRef(new Map<string, Place>());
  const view = useRef<Place>({ x: 0, width: 0 });
  const selected = items.find((item) => item.selected)?.key;

  function show(key: string | undefined) {
    const place = key === undefined ? undefined : places.current.get(key);
    const { x, width } = view.current;
    if (!place || width === 0) return;
    const end = place.x + place.width;
    if (place.x >= x && end <= x + width) return;
    const next = place.x < x ? place.x : end - width;
    view.current = { x: next, width };
    scroller.current?.scrollTo({ x: next, animated: true });
  }

  useEffect(() => show(selected), [selected]);

  return (
    <ScrollView
      ref={scroller}
      horizontal
      accessibilityLabel={label}
      keyboardShouldPersistTaps="always"
      showsHorizontalScrollIndicator={false}
      scrollEventThrottle={64}
      onScroll={({ nativeEvent }) => {
        view.current.x = nativeEvent.contentOffset.x;
      }}
      onLayout={({ nativeEvent }) => {
        view.current.width = nativeEvent.layout.width;
        show(selected);
      }}
      style={styles.strip}
    >
      {items.map((item) => (
        <Pressable
          key={item.key}
          accessibilityRole="button"
          accessibilityLabel={item.spoken ?? item.label}
          accessibilityState={{ selected: item.selected }}
          onPress={item.onPress}
          onLayout={({ nativeEvent }) => {
            const { x, width } = nativeEvent.layout;
            places.current.set(item.key, { x, width });
            if (item.key === selected) show(selected);
          }}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <View style={[styles.face, { borderRadius: radius }, item.selected && styles.selected]}>
            <Text
              size="small"
              strong={item.selected}
              color={item.selected ? "primary" : "mutedForeground"}
            >
              {item.label}
            </Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { flex: 1 },
  item: {
    minWidth: CONTROL_HEIGHT,
    minHeight: CONTROL_HEIGHT,
    justifyContent: "center",
  },
  // Smaller than what can be tapped, so that two under each other stay apart
  face: {
    minHeight: CONTROL_HEIGHT - 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  selected: { backgroundColor: COLORS.muted },
  pressed: { opacity: 0.6 },
});
