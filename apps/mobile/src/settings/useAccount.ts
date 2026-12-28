import { useEffect, useMemo, useState } from "react";
import { useSession } from "@/auth/SessionProvider";
import { SERVER } from "@/server/current";
import type { Result } from "@/server/request";
import { useSync } from "@/sync/SyncProvider";
import { accountApi, type Account } from "./account";

// Asked for each time the page opens: a device list from earlier could be wrong
export function useAccount() {
  const { session } = useSession();
  const { refresh } = useSync();
  const token = session?.token;
  const api = useMemo(() => accountApi(SERVER, token), [token]);
  const [loaded, setLoaded] = useState<Result<Account>>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let left = false;
    void api.load().then((result) => {
      if (!left) setLoaded(result);
    });
    return () => {
      left = true;
    };
  }, [api, attempt]);

  const update = (change: (account: Account) => Account) =>
    setLoaded((now) => (now?.ok ? { ok: true, value: change(now.value) } : now));

  return {
    api,
    account: loaded?.ok ? loaded.value : undefined,
    error: loaded && !loaded.ok ? loaded.error : undefined,
    retry() {
      setLoaded(undefined);
      setAttempt((count) => count + 1);
    },
    async rename(username: string): Promise<string | undefined> {
      const result = await api.rename(username);
      if (!result.ok) return result.error;
      update((account) => ({ ...account, ...result.value }));
      // Lists show people by their name
      void refresh();
    },
    async draw(avatar: string | null): Promise<string | undefined> {
      const result = await api.draw(avatar);
      if (!result.ok) return result.error;
      update((account) => ({ ...account, ...result.value }));
      void refresh();
    },
    async moveTo(timezone: string): Promise<string | undefined> {
      const result = await api.moveTo(timezone);
      if (!result.ok) return result.error;
      update((account) => ({ ...account, ...result.value }));
      void refresh();
    },
    async signOutDevice(id: number): Promise<string | undefined> {
      const result = await api.signOut(id);
      if (!result.ok) return result.error;
      update((account) => ({
        ...account,
        devices: account.devices.filter((device) => device.id !== id),
      }));
    },
  };
}
