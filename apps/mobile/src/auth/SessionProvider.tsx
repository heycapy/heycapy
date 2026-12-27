import { createContext, use, useEffect, useState, type PropsWithChildren } from "react";
import * as Device from "expo-device";
import type { Result } from "@/server/request";
import { SERVER } from "@/server/current";
import { createSession, endSession, type Session } from "./api";
import { NOT_SAVED_ERROR } from "./constants";
import { clearSession, readSession, saveSession } from "./session-store";

type SessionContext = {
  // undefined until the phone's storage has been read
  session: Session | null | undefined;
  signIn: (email: string, code: string) => Promise<Result<Session>>;
  signOut: () => Promise<void>;
};

const Context = createContext<SessionContext | null>(null);

export function useSession(): SessionContext {
  const value = use(Context);
  if (!value) throw new Error("useSession needs a SessionProvider above it");
  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>();

  useEffect(() => {
    void readSession().then(setSession);
  }, []);

  async function signIn(email: string, code: string): Promise<Result<Session>> {
    const result = await createSession(SERVER, email, code, Device.modelName);
    if (!result.ok) return result;
    try {
      await saveSession(result.value);
    } catch {
      void endSession(SERVER, result.value.token);
      return { ok: false, error: NOT_SAVED_ERROR };
    }
    setSession(result.value);
    return result;
  }

  async function signOut() {
    if (!session) return;
    await clearSession();
    setSession(null);
    // Without a connection the server keeps the device listed, where the web app can sign it out
    void endSession(SERVER, session.token);
  }

  return <Context value={{ session, signIn, signOut }}>{children}</Context>;
}
