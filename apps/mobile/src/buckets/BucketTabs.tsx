import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { COLORS, CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { bucketColor } from "./color";

type BucketTabsProps = {
  buckets: SyncedBucket[];
  openId: number;
  onOpen: (id: number) => void;
};

export function BucketTabs({ buckets, openId, onOpen }: BucketTabsProps) {
  const { bucketTab, display, radius } = useLookParts();
  const pill = bucketTab === "pill";
  return (
    <View style={styles.strip}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="tablist"
        contentContainerStyle={styles.tabs}
      >
        {buckets.map((bucket) => {
          const open = bucket.id === openId;
          const color = bucketColor(bucket.colorIndex);
          return (
            <Pressable
              key={bucket.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: open }}
              onPress={() => onOpen(bucket.id)}
              style={styles.tab}
            >
              <View
                style={[
                  styles.label,
                  pill && { borderRadius: radius },
                  pill && open && styles.pillOpen,
                ]}
              >
                {pill && open && <View style={[styles.dot, { backgroundColor: color }]} />}
                <Text
                  size="small"
                  color={open ? "foreground" : "mutedForeground"}
                  numberOfLines={1}
                  style={[display, styles.name]}
                >
                  {bucket.icon ? `${bucket.icon} ${bucket.name}` : bucket.name}
                </Text>
                {!pill && open && <View style={[styles.underline, { backgroundColor: color }]} />}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  tabs: { paddingHorizontal: SPACE.small },
  tab: { minHeight: CONTROL_HEIGHT, justifyContent: "center" },
  label: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.small,
    paddingHorizontal: 12,
    paddingVertical: SPACE.small,
  },
  pillOpen: { backgroundColor: COLORS.muted },
  name: { maxWidth: 180 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  underline: { position: "absolute", left: 12, bottom: 2, width: 12, height: 2 },
});
