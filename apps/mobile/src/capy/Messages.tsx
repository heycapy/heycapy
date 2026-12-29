import { useMemo, useRef } from "react";
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { listBuckets } from "@heycapy/core/buckets/list";
import { canChange, itemsOf } from "@/buckets/items";
import { Capy } from "@/components/Capy";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { useLookParts } from "@/looks/LookProvider";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { Answer, type Openable } from "./Answer";
import { useChat } from "./ChatProvider";
import { FIRST_REPLIES } from "./constants";
import { ReportAnswer } from "./report/ReportAnswer";

type MessagesProps = {
  // Out of credits, so nothing more can be said
  quiet: boolean;
  onOpen: (bucketId: number, itemId: string) => void;
};

export function Messages({ quiet, onOpen }: MessagesProps) {
  const styles = useStyles();
  const { bubbleRadius } = useLookParts();
  const { messages, doing, stopped, error, send } = useChat();
  const { snapshot, userId } = useSync();
  const list = useRef<ScrollViewInstance>(null);
  const openable = useMemo<Openable>(() => {
    if (!snapshot) return new Map();
    const buckets = listBuckets(snapshot.records, userId).filter(canChange);
    return new Map(
      buckets.flatMap((bucket) =>
        itemsOf(snapshot, bucket, userId).map((item) => [item.id, bucket] as const)
      )
    );
  }, [snapshot, userId]);

  const last = messages.at(-1);
  const waiting = doing !== null;
  const offered = waiting || quiet ? [] : (last?.replies ?? []);
  const replies = (choices: string[]) =>
    choices.map((reply) => (
      <TextButton key={reply} label={reply} onPress={() => void send(reply)} />
    ));

  if (messages.length === 0) {
    return (
      <ScrollView
        key="empty"
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        style={styles.list}
        contentContainerStyle={styles.empty}
      >
        <Capy size={72} />
        <Text color="mutedForeground">what can I do?</Text>
        {!quiet && <View style={[styles.replies, styles.centered]}>{replies(FIRST_REPLIES)}</View>}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      key="messages"
      ref={list}
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
      onLayout={() => list.current?.scrollToEnd({ animated: false })}
      style={styles.list}
      contentContainerStyle={styles.messages}
    >
      {messages.map(({ id, role, text }, index) =>
        role === "user" ? (
          <View key={id} style={[styles.mine, { borderRadius: bubbleRadius }]}>
            <Text>{text}</Text>
          </View>
        ) : (
          <View key={id} style={styles.answer}>
            <Answer text={text} openable={openable} onOpen={onOpen} />
            <ReportAnswer question={messages[index - 1]?.text ?? ""} answer={text} />
          </View>
        )
      )}
      {offered.length > 0 && <View style={styles.replies}>{replies(offered)}</View>}
      {waiting && (
        <View accessible accessibilityLiveRegion="polite" style={styles.doing}>
          <Capy size={32} />
          <Text color="mutedForeground" style={styles.doingText}>
            {doing}…
          </Text>
        </View>
      )}
      {stopped && (
        <Text size="small" color="mutedForeground">
          stopped
        </Text>
      )}
      {error !== null && (
        <Text accessibilityRole="alert" size="small" color="destructive">
          {error}
        </Text>
      )}
    </ScrollView>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    list: { flex: 1 },
    messages: { gap: SPACE.medium, paddingHorizontal: SPACE.medium, paddingVertical: SPACE.small },
    empty: {
      flexGrow: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: SPACE.small,
      paddingHorizontal: SPACE.medium,
    },
    mine: {
      alignSelf: "flex-end",
      maxWidth: "82%",
      paddingHorizontal: SPACE.medium,
      paddingVertical: 10,
      backgroundColor: colors.muted,
    },
    answer: { gap: 6 },
    // The pills have room around them that can be tapped, which already keeps the rows apart
    replies: { flexDirection: "row", flexWrap: "wrap", columnGap: SPACE.small, marginTop: -6 },
    centered: { justifyContent: "center" },
    doing: { flexDirection: "row", alignItems: "center", gap: SPACE.small },
    doingText: { flex: 1 },
  })
);
