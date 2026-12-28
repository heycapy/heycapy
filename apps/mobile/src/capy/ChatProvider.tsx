import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import { fetch } from "expo/fetch";
import type { ChatCredits } from "@heycapy/core/capy/chat";
import type { Session } from "@/auth/api";
import { SERVER } from "@/server/current";
import { useServerCall } from "@/server/useServerCall";
import { useSync } from "@/sync/SyncProvider";
import { creditsCall } from "./chat-calls";
import { createChatStore, type ChatState, type ChatStore } from "./chat-store";
import { streamChat } from "./chat-stream";

type Chat = ChatState &
  Pick<ChatStore, "send" | "stop" | "startNew" | "open"> & {
    credits: ChatCredits;
    checkCredits: () => Promise<void>;
  };

const Context = createContext<Chat | null>(null);

export function useChat(): Chat {
  const value = use(Context);
  if (!value) throw new Error("useChat needs a ChatProvider above it");
  return value;
}

export function ChatProvider({ session, children }: PropsWithChildren<{ session: Session }>) {
  const call = useServerCall();
  const { refresh } = useSync();
  const [credits, setCredits] = useState<ChatCredits>(null);

  const checkCredits = useCallback(async () => {
    const result = await call(creditsCall);
    if (result.ok) setCredits(result.value.credits);
  }, [call]);

  const [store] = useState(() =>
    createChatStore(
      (message, signal, onEvent) =>
        streamChat({ fetch, server: SERVER, token: session.token, message, signal, onEvent }),
      () => {
        void refresh();
        void checkCredits();
      }
    )
  );
  const state = useSyncExternalStore(store.subscribe, store.getState);
  useEffect(() => store.close, [store]);

  const { send, stop, startNew, open } = store;
  const value = useMemo(
    () => ({ ...state, credits, checkCredits, send, stop, startNew, open }),
    [state, credits, checkCredits, send, stop, startNew, open]
  );
  return <Context value={value}>{children}</Context>;
}
