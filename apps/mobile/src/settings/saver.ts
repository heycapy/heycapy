import type { Result } from "@/server/request";

type SaverOptions<Patch> = {
  send: (patch: Patch) => Promise<Result<undefined>>;
  waitMs: number;
  onSaved: () => void;
  onFailed: (error: string) => void;
};

// A wheel changes a setting many times on its way: only what it stops on is sent. One request at a
// time, so the last change is also the last to arrive
export function createSaver<Patch extends object>({
  send,
  waitMs,
  onSaved,
  onFailed,
}: SaverOptions<Patch>) {
  let waiting: Patch | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sending = Promise.resolve();

  function flush(): Promise<void> {
    clearTimeout(timer);
    const patch = waiting;
    waiting = null;
    if (patch) {
      sending = sending.then(async () => {
        const result = await send(patch);
        if (result.ok) onSaved();
        else onFailed(result.error);
      });
    }
    return sending;
  }

  return {
    change(patch: Patch) {
      waiting = waiting ? { ...waiting, ...patch } : patch;
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), waitMs);
    },
    flush,
  };
}
