import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { idInAddress, itemLink } from "@heycapy/core/items/item-link";
import { bucketColor } from "@/buckets/color";
import { ListDot } from "@/buckets/ListDot";
import { Text } from "@/components/Text";
import { CONTROL_HEIGHT, SPACE } from "@/theme/constants";
import { useTheme } from "@/theme/ThemeProvider";
import { aboutItem, parseMarkdown, type Inline } from "./markdown";

// The bucket of an item that can be opened, by the item's id
export type Openable = ReadonlyMap<string, SyncedBucket>;

type AnswerProps = {
  text: string;
  openable: Openable;
  onOpen: (bucketId: number, itemId: string) => void;
};

export function Answer({ text, openable, onOpen }: AnswerProps) {
  const { theme } = useTheme();
  const blocks = useMemo(() => parseMarkdown(text), [text]);

  function linked(link: string | undefined) {
    const itemId = link && idInAddress(link);
    const bucket = itemId && openable.get(itemId);
    return bucket ? { bucket, open: () => onOpen(bucket.id, itemId) } : undefined;
  }

  const words = (inlines: Inline[]) =>
    inlines.map(({ text: part, strong, link }, index) => {
      const item = linked(link);
      const address = link && !item && !itemLink(link) && !link.includes(part) ? ` (${link})` : "";
      return (
        <Text
          key={index}
          strong={strong}
          {...(item && {
            color: "primarySoftForeground",
            accessibilityRole: "link",
            onPress: item.open,
          })}
        >
          {part}
          {address}
        </Text>
      );
    });

  return (
    <View style={styles.answer}>
      {blocks.map((block, index) => {
        if (block.kind !== "item") {
          return (
            <Text key={index} strong={block.kind === "heading"}>
              {words(block.inlines)}
            </Text>
          );
        }
        const [first, ...rest] = block.inlines;
        const item = linked(first?.link);
        if (item) {
          const about = aboutItem(rest);
          return (
            <Pressable
              key={index}
              accessibilityRole="button"
              accessibilityLabel={about ? `${first.text}, ${about}` : first.text}
              accessibilityHint="opens it to edit"
              onPress={item.open}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            >
              <ListDot color={bucketColor(theme, item.bucket.colorIndex)} />
              <View style={styles.about}>
                <Text style={styles.title}>{first.text}</Text>
                {about !== "" && (
                  <Text size="small" color="mutedForeground">
                    {about}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        }
        return (
          <View key={index} style={[styles.line, block.depth > 0 && styles.deeper]}>
            <Text color="mutedForeground">{block.mark}</Text>
            <Text style={styles.words}>{words(block.inlines)}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  answer: { gap: 6 },
  item: { minHeight: CONTROL_HEIGHT, flexDirection: "row", alignItems: "center", gap: 12 },
  // What is said about it goes to the right, or below the title when both don't fit
  about: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: 12,
    paddingVertical: 6,
  },
  title: { flexShrink: 1 },
  line: { flexDirection: "row", gap: SPACE.small },
  deeper: { marginLeft: SPACE.medium },
  words: { flex: 1 },
  pressed: { opacity: 0.6 },
});
