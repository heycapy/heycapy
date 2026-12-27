import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import { AppState } from "react-native";
import { syncOnce } from "@heycapy/core/sync/engine";
import type { Session } from "@/auth/api";
import { SERVER } from "@/server/current";
import { syncStorage } from "./device-storage";
import { createSyncStore, type SyncState, type SyncStore } from "./store";
import { tokenTransport } from "./transport";

type SyncContext = SyncState &
  Pick<SyncStore, "refresh" | "change" | "dismissRefusals" | "countUnsent"> & {
    userId: number;
    signOut: () => Promise<void>;
  };

const Context = createContext<SyncContext | null>(null);

export function useSync(): SyncContext {
  const value = use(Context);
  if (!value) throw new Error("useSync needs a SyncProvider above it");
  return value;
}

type SyncProviderProps = PropsWithChildren<{
  session: Session;
  endSession: () => Promise<void>;
}>;

// Needs the token as its key: a store belongs to one sign-in
export function SyncProvider({ session, endSession, children }: SyncProviderProps) {
  const userId = session.user.id;
  const [store] = useState(() =>
    createSyncStore({
      userId,
      storage: syncStorage,
      round: (stop) =>
        syncOnce(
          syncStorage,
          tokenTransport({ server: SERVER, token: session.token, stop }),
          userId
        ),
    })
  );
  const state = useSyncExternalStore(store.subscribe, store.getState);

  const end = useRef(endSession);
  useEffect(() => {
    end.current = endSession;
  });

  useEffect(() => {
    store.start(AppState.currentState === "active", () => end.current());
    const listener = AppState.addEventListener("change", (now) =>
      store.setActive(now === "active")
    );
    return () => {
      listener.remove();
      store.setActive(false);
    };
  }, [store]);

  async function signOut() {
    await store.clear();
    await endSession();
  }

  const { refresh, change, dismissRefusals, countUnsent } = store;
  return (
    <Context value={{ ...state, userId, refresh, change, dismissRefusals, countUnsent, signOut }}>
      {children}
    </Context>
  );
}
