import type { ReminderSettingsPatch } from "@heycapy/core/reminders/settings";
import type { Result } from "@/server/request";

type SaverOptions = {
  send: (patch: ReminderSettingsPatch) => Promise<Result<undefined>>;
  waitMs: number;
  onSaved: () => void;
  onFailed: (error: string) => void;
};

export type Saver = ReturnType<typeof createSaver>;

// A wheel changes a setting many times on its way: only what it stops on is sent. One request at a
// time, so the last change is also the last to arrive
export function createSaver({ send, waitMs, onSaved, onFailed }: SaverOptions) {
  let waiting: ReminderSettingsPatch | null = null;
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
    change(patch: ReminderSettingsPatch) {
      waiting = { ...waiting, ...patch };
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), waitMs);
    },
    flush,
  };
}
