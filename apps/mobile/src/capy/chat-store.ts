import type { ChatEvent, ChatMessage } from "@heycapy/core/capy/chat";

export type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
  replies?: string[];
};

export type ChatState = {
  messages: Message[];
  chatId: number | null;
  // What capy is doing, null when it is done
  doing: string | null;
  // The last answer was stopped by the person
  stopped: boolean;
  error: string | null;
};

type Stream = (
  message: ChatMessage,
  signal: AbortSignal,
  onEvent: (event: ChatEvent) => void
) => Promise<string | undefined>;

const EMPTY: ChatState = { messages: [], chatId: null, doing: null, stopped: false, error: null };

// The open chat. It lives above the drawer, so closing that doesn't stop an answer
export function createChatStore(stream: Stream, onAnswered: () => void) {
  let state = EMPTY;
  let running: AbortController | null = null;
  let lastId = 0;
  const listeners = new Set<() => void>();

  function set(next: Partial<ChatState>) {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
  }

  const message = (role: Message["role"], text: string, replies?: string[]): Message => ({
    id: ++lastId,
    role,
    text,
    ...(replies && { replies }),
  });

  function cancel() {
    running?.abort();
    running = null;
  }

  async function send(typed: string): Promise<void> {
    const text = typed.trim();
    if (text === "" || running) return;
    const mine = new AbortController();
    running = mine;
    set({
      messages: [...state.messages, message("user", text)],
      doing: "thinking",
      stopped: false,
      error: null,
    });

    const problem = await stream({ text, chatId: state.chatId }, mine.signal, (event) => {
      if (running !== mine) return;
      if (event.type === "status") set({ doing: event.text });
      if (event.type === "error") set({ error: event.error });
      if (event.type === "done") set({ chatId: event.sessionId });
      if (event.type === "reply") {
        const answer = message("assistant", event.text, event.replies);
        set({ messages: [...state.messages, answer], doing: null });
      }
    });
    if (running !== mine) return;
    running = null;
    set({ doing: null, error: problem ?? state.error });
    onAnswered();
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getState: () => state,
    send,
    // Only the waiting stops: capy may already have changed something
    stop() {
      if (!running) return;
      cancel();
      set({ doing: null, stopped: true });
      onAnswered();
    },
    startNew() {
      cancel();
      set(EMPTY);
    },
    open(chatId: number, past: { role: Message["role"]; content: string }[]) {
      cancel();
      set({
        ...EMPTY,
        chatId,
        messages: past.map(({ role, content }) => message(role, content)),
      });
    },
    close: cancel,
  };
}

export type ChatStore = ReturnType<typeof createChatStore>;
