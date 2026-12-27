import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { AppState } from "react-native";
import { syncOnce } from "@heycapy/core/sync/engine";
import type { Session } from "@/auth/api";
import { SERVER } from "@/server/current";
import { syncStorage } from "./device-storage";
import { createSyncRunner, type SyncRunner, type SyncStatus } from "./runner";
import { readSnapshot, type Snapshot } from "./snapshot";
import { tokenTransport } from "./transport";

type SyncContext = {
  userId: number;
  // undefined until the phone's database has been read
  snapshot: Snapshot | undefined;
  // undefined until the first round has ended
  status: SyncStatus | undefined;
  refresh: () => Promise<void>;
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

export function SyncProvider({ session, endSession, children }: SyncProviderProps) {
  const { token } = session;
  const userId = session.user.id;
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [status, setStatus] = useState<SyncStatus>();
  const runner = useRef<SyncRunner | null>(null);
  const end = useRef(endSession);
  useEffect(() => {
    end.current = endSession;
  });

  useEffect(() => {
    let gone = false;

    async function show(after?: SyncStatus) {
      try {
        const read = await readSnapshot(syncStorage, userId);
        if (gone) return;
        setSnapshot(read);
        if (after) setStatus(after);
      } catch {
        if (!gone) setStatus("failed");
      }
    }

    const current = createSyncRunner({
      round: (stop) =>
        syncOnce(syncStorage, tokenTransport({ server: SERVER, token, stop }), userId),
      async onRound(outcome) {
        if (outcome !== "signedOut") return show(outcome);
        // Signed out from another device: what was downloaded goes, unsent changes wait for the
        // same person to come back
        await syncStorage.resetRecords().catch(() => undefined);
        if (!gone) await end.current();
      },
    });
    runner.current = current;

    void show();
    current.setActive(AppState.currentState === "active");
    const listener = AppState.addEventListener("change", (state) =>
      current.setActive(state === "active")
    );
    return () => {
      gone = true;
      listener.remove();
      void current.stop();
    };
  }, [token, userId]);

  const refresh = useCallback(async () => runner.current?.syncNow(), []);

  async function signOut() {
    await runner.current?.stop();
    // If this fails the data stays hidden: it is only ever shown to the person it belongs to
    await syncStorage.wipe().catch(() => undefined);
    await endSession();
  }

  return <Context value={{ userId, snapshot, status, refresh, signOut }}>{children}</Context>;
}
