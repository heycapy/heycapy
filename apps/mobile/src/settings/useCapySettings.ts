import { useEffect, useMemo, useState } from "react";
import type { CapySettings, CapySettingsPatch } from "@heycapy/core/capy/settings";
import { useSession } from "@/auth/SessionProvider";
import { SERVER } from "@/server/current";
import { capyApi, createCapyChanges } from "./capy";

type Loaded = {
  settings: CapySettings;
  change: (patch: CapySettingsPatch) => Promise<string | undefined>;
};

export function useCapySettings() {
  const { session } = useSession();
  const token = session?.token;
  const api = useMemo(() => capyApi(SERVER, token), [token]);
  const [loaded, setLoaded] = useState<Loaded>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let left = false;
    void api.load().then((result) => {
      if (left) return;
      if (!result.ok) return setError(result.error);
      const change = createCapyChanges({
        saved: result.value,
        send: api.change,
        onShow: (settings) => setLoaded({ settings, change }),
      });
      setLoaded({ settings: result.value, change });
    });
    return () => {
      left = true;
    };
  }, [api, attempt]);

  return {
    loaded,
    error,
    retry() {
      setError(undefined);
      setAttempt((count) => count + 1);
    },
  };
}
