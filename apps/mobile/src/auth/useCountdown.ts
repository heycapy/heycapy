import { useEffect, useState } from "react";

// Running from the first render. It counts by the clock: timers stop while the person is in their
// mail app reading the code
export function useCountdown(seconds: number) {
  const [now, setNow] = useState(() => Date.now());
  const [endsAt, setEndsAt] = useState(() => now + seconds * 1000);
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const running = left > 0;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  function restart() {
    const startedAt = Date.now();
    setNow(startedAt);
    setEndsAt(startedAt + seconds * 1000);
  }

  return { left, restart };
}
