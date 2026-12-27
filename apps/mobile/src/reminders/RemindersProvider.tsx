import { createContext, use, useEffect, useState, type PropsWithChildren } from "react";
import { AppState } from "react-native";
import { planReminders } from "@heycapy/core/reminders/plan";
import { browserTimezone } from "@heycapy/core/time/editor";
import { useSync } from "@/sync/SyncProvider";
import { saveChoice, savedChoice } from "./choice-store";
import { MAX_SCHEDULED, type ReminderChoice } from "./constants";
import { askForNotifications, notificationsAllowed, phoneReminders } from "./notifier";
import { useReminderTap } from "./useReminderTap";

type RemindersContext = {
  // undefined until the person has picked
  choice: ReminderChoice | undefined;
  // undefined until the phone has said
  allowed: boolean | undefined;
  failed: boolean;
  turnOn: () => Promise<void>;
  turnOff: () => void;
};

const Context = createContext<RemindersContext | null>(null);

export function useReminders(): RemindersContext {
  const value = use(Context);
  if (!value) throw new Error("useReminders needs a RemindersProvider above it");
  return value;
}

export function RemindersProvider({ children }: PropsWithChildren) {
  const { snapshot, userId } = useSync();
  const [choice, setChoice] = useState(savedChoice);
  const [allowed, setAllowed] = useState<boolean>();
  const [failed, setFailed] = useState(false);
  useReminderTap();

  // It can be changed in the phone's settings while the app waits
  useEffect(() => {
    const check = () =>
      notificationsAllowed().then(setAllowed, () => {
        setFailed(true);
      });
    void check();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    return () => listener.remove();
  }, []);

  useEffect(() => {
    if (!snapshot) return;
    const plan =
      choice === "on" && allowed
        ? planReminders({
            records: snapshot.records,
            queue: snapshot.queue,
            userId,
            settings: snapshot.reminderSettings,
            deviceZone: browserTimezone(),
            now: new Date(),
            limit: MAX_SCHEDULED,
          })
        : [];
    phoneReminders.show(plan).then(
      () => setFailed(false),
      () => setFailed(true)
    );
  }, [snapshot, userId, choice, allowed]);

  // Signed out: the next person on this phone must not see them
  useEffect(() => () => void phoneReminders.show([]).catch(() => undefined), []);

  function pick(next: ReminderChoice) {
    setChoice(next);
    saveChoice(next);
  }

  async function turnOn() {
    try {
      setAllowed(await askForNotifications());
      pick("on");
    } catch {
      setFailed(true);
    }
  }

  return (
    <Context value={{ choice, allowed, failed, turnOn, turnOff: () => pick("off") }}>
      {children}
    </Context>
  );
}
