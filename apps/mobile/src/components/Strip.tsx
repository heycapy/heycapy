import { useEffect, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, type ScrollViewInstance } from "react-native";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { Text } from "./Text";

export type StripItem = {
  key: string;
  label: string;
  // A small line over the label
  over?: string;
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
      contentContainerStyle={styles.items}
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
          style={({ pressed }) => [
            styles.item,
            { borderRadius: radius },
            item.selected && styles.selected,
            pressed && styles.pressed,
          ]}
        >
          {item.over !== undefined && (
            <Text
              size="small"
              color={item.selected ? "primaryForeground" : "mutedForeground"}
              style={styles.over}
            >
              {item.over}
            </Text>
          )}
          <Text
            size={item.over === undefined ? "small" : undefined}
            strong={item.selected}
            color={item.selected ? "primaryForeground" : "foreground"}
            style={item.over !== undefined && styles.under}
          >
            {item.label}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { flex: 1 },
  items: { gap: SPACE.small },
  item: {
    minWidth: CONTROL_HEIGHT,
    minHeight: CONTROL_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    backgroundColor: COLORS.muted,
  },
  over: { fontSize: 12, lineHeight: 15 },
  under: { lineHeight: 21 },
  selected: { backgroundColor: COLORS.primary },
  pressed: { opacity: 0.6 },
});
