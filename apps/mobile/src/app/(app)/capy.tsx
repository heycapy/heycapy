import { useEffect, useMemo, useRef, useState } from "react";
import { Stack, useRouter } from "expo-router";
import { BackHandler, Keyboard, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SheetCommands } from "react-native-screens";
import { agree, hasAgreed } from "@/capy/agreed";
import { Agree } from "@/capy/Agree";
import { ChatInput } from "@/capy/ChatInput";
import { useChat } from "@/capy/ChatProvider";
import { OUT_OF_CREDITS } from "@/capy/constants";
import { creditsLeftText } from "@/capy/credits-left";
import { Messages } from "@/capy/Messages";
import { PastChats } from "@/capy/PastChats";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { ToolButton } from "@/components/ToolButton";
import { useKeyboardHeight } from "@/components/use-keyboard-height";
import { useLookParts } from "@/looks/LookProvider";
import { PageBar } from "@/settings/PageBar";
import { useSync } from "@/sync/SyncProvider";
import { SPACE } from "@/theme/constants";

export default function CapyChat() {
  const router = useRouter();
  const { userId } = useSync();
  const { bottom } = useSafeAreaInsets();
  const { display } = useLookParts();
  const { doing, credits, checkCredits, send, stop, startNew } = useChat();
  const [agreed, setAgreed] = useState(() => hasAgreed(userId));
  const [past, setPast] = useState(false);
  const [text, setText] = useState("");
  const keyboard = useKeyboardHeight();
  const sheet = useRef<SheetCommands>(null);
  // Expo Router has no option of its own for changing the height of an open drawer
  const options = useMemo(() => ({ unstable_nativeProps: { sheetRef: sheet } }), []);
  const close = () => router.back();
  const out = credits !== null && credits.left <= 0;

  useEffect(() => {
    void checkCredits();
  }, [checkCredits]);

  useEffect(() => {
    if (!past) return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      setPast(false);
      return true;
    });
    return () => listener.remove();
  }, [past]);

  function submit() {
    if (text.trim() === "" || doing !== null) return;
    void send(text);
    setText("");
  }

  function openItem(bucketId: number, itemId: string) {
    Keyboard.dismiss();
    router.push({ pathname: "/edit", params: { bucket: bucketId, item: itemId } });
  }

  const chat = (
    <>
      <View style={styles.bar}>
        <Text accessibilityRole="header" size="title" strong style={[styles.name, display]}>
          capy
        </Text>
        {agreed && (
          <>
            <ToolButton
              icon="clock"
              label="past chats"
              onPress={() => {
                Keyboard.dismiss();
                setPast(true);
              }}
            />
            <ToolButton icon="plus" label="new chat" onPress={startNew} />
          </>
        )}
        <TextButton label="done" onPress={close} />
      </View>
      {agreed ? (
        <>
          <Messages quiet={out} onOpen={openItem} />
          <View style={styles.foot}>
            {credits && (
              <Text
                size="small"
                color={out ? "destructive" : "mutedForeground"}
                style={styles.credits}
              >
                {out ? OUT_OF_CREDITS : creditsLeftText(credits.left)}
              </Text>
            )}
            <ChatInput
              value={text}
              waiting={doing !== null}
              disabled={out && doing === null}
              onChange={setText}
              onFocus={() => sheet.current?.selectDetent("last")}
              onSend={submit}
              onStop={stop}
            />
          </View>
        </>
      ) : (
        <Agree
          onAgree={() => {
            agree(userId);
            setAgreed(true);
          }}
          onClose={close}
        />
      )}
    </>
  );

  return (
    <>
      <Stack.Screen options={options} />
      <View
        // An iPhone's sheet stretches a scroll view over all of itself when no real view is around it
        collapsable={false}
        style={[
          styles.drawer,
          { paddingBottom: keyboard > 0 ? keyboard + SPACE.small : Math.max(bottom, SPACE.medium) },
        ]}
      >
        {past ? (
          <>
            <PageBar from="capy" onBack={() => setPast(false)} onClose={close} />
            <PastChats onOpened={() => setPast(false)} />
          </>
        ) : (
          chat
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  drawer: { flex: 1, paddingTop: SPACE.medium },
  bar: { flexDirection: "row", alignItems: "center", paddingHorizontal: SPACE.medium },
  name: { flex: 1 },
  foot: { gap: SPACE.small, paddingHorizontal: SPACE.medium, paddingTop: SPACE.small },
  credits: { textAlign: "center" },
});
