import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import type { PastChatInfo } from "@heycapy/core/capy/chat";
import { UNDO_MS } from "@/buckets/constants";
import { Loading } from "@/components/Loading";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { ToolButton } from "@/components/ToolButton";
import { useLookParts } from "@/looks/LookProvider";
import { useServerCall } from "@/server/useServerCall";
import { LoadProblem } from "@/settings/LoadProblem";
import { ROW } from "@/settings/row";
import { Rows } from "@/settings/Rows";
import { SPACE } from "@/theme/constants";
import { chatDay } from "./chat-day";
import { deleteChatCall, pastChatCall, pastChatsCall } from "./chat-calls";
import { useChat } from "./ChatProvider";
import { NO_CHATS, NOT_DELETED } from "./constants";

export function PastChats({ onOpened }: { onOpened: () => void }) {
  const call = useServerCall();
  const { heading } = useLookParts();
  const { chatId, open, startNew } = useChat();
  const [chats, setChats] = useState<PastChatInfo[]>();
  const [error, setError] = useState<string>();
  // Deleted, but it can still be undone
  const [leaving, setLeaving] = useState<number | null>(null);
  const held = useRef<{ id: number; timer: ReturnType<typeof setTimeout> } | null>(null);

  const load = useCallback(async () => {
    const result = await call(pastChatsCall);
    if (result.ok) setChats(result.value.chats);
    setError(result.ok ? undefined : result.error);
  }, [call]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  function retry() {
    setError(undefined);
    void load();
  }

  const settle = useCallback(async () => {
    const gone = held.current;
    if (!gone) return;
    clearTimeout(gone.timer);
    held.current = null;
    setLeaving(null);
    setChats((all) => all?.filter(({ id }) => id !== gone.id));
    const result = await call(deleteChatCall(gone.id));
    if (result.ok) return;
    Alert.alert(NOT_DELETED, result.error);
    void load();
  }, [call, load]);
  // Leaving the page is the end of the time to undo
  useEffect(() => () => void settle(), [settle]);

  function remove(id: number) {
    void settle();
    held.current = { id, timer: setTimeout(() => void settle(), UNDO_MS) };
    setLeaving(id);
    if (id === chatId) startNew();
  }

  function undo() {
    clearTimeout(held.current?.timer);
    held.current = null;
    setLeaving(null);
  }

  async function show(id: number) {
    const result = await call(pastChatCall(id));
    if (!result.ok) return setError(result.error);
    open(id, result.value.messages);
    onOpened();
  }

  const now = new Date();
  return (
    <ScrollView nestedScrollEnabled style={styles.page} contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={heading}>
        past chats
      </Text>
      {error !== undefined && <LoadProblem error={error} onRetry={retry} />}
      {!chats && error === undefined && <Loading />}
      {chats?.length === 0 && <Text color="mutedForeground">{NO_CHATS}</Text>}
      <Rows>
        {chats?.map(({ id, title, updatedAt }) =>
          id === leaving ? (
            <View key={id} style={ROW.row}>
              <Text color="mutedForeground" style={ROW.label}>
                deleted
              </Text>
              <TextButton label="undo" onPress={undo} />
            </View>
          ) : (
            <View key={id} style={ROW.row}>
              <Pressable
                accessibilityRole="button"
                onPress={() => void show(id)}
                style={({ pressed }) => [styles.chat, pressed && ROW.pressed]}
              >
                <Text numberOfLines={1}>{title}</Text>
                <Text size="small" color="mutedForeground">
                  {chatDay(updatedAt, now)}
                </Text>
              </Pressable>
              <View style={styles.trash}>
                <ToolButton icon="trash" label={`delete ${title}`} onPress={() => remove(id)} />
              </View>
            </View>
          )
        )}
      </Rows>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { gap: SPACE.small, paddingHorizontal: SPACE.medium, paddingBottom: SPACE.large },
  chat: { flex: 1, gap: 2, paddingVertical: 10 },
  // Lines the icon up with the edge, its button has room around it
  trash: { marginRight: -12 },
});
