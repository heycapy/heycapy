import { useEffect, useState } from "react";
import type { Result } from "@/server/request";
import { useServerCall, type ServerCall } from "@/server/useServerCall";

// Asked for when the page opens, and again after a problem. `call` has to stay the same one
export function useLoaded<T>(what: ServerCall<T>) {
  const call = useServerCall();
  const [loaded, setLoaded] = useState<Result<T>>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let left = false;
    void call(what).then((result) => {
      if (!left) setLoaded(result);
    });
    return () => {
      left = true;
    };
  }, [call, what, attempt]);

  return {
    value: loaded?.ok ? loaded.value : undefined,
    error: loaded && !loaded.ok ? loaded.error : undefined,
    show: (value: T) => setLoaded({ ok: true, value }),
    retry() {
      setLoaded(undefined);
      setAttempt((count) => count + 1);
    },
  };
}
