import {
  createContext,
  use,
  useCallback,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { AppState } from "react-native";
import { planAlarms, planReminders, rungItems } from "@heycapy/core/reminders/plan";
import { browserTimezone } from "@heycapy/core/time/editor";
import { useSync } from "@/sync/SyncProvider";
import { alarmPermission, askForAlarms, clearAlarms, endAlarms, setAlarms } from "./alarms";
import { saveChoice, savedChoice } from "./choice-store";
import {
  JUST_RUNG_MS,
  MAX_ALARMS,
  MAX_SCHEDULED,
  type AlarmPermission,
  type ReminderChoice,
} from "./constants";
import { notificationsFor } from "./notifications";
import {
  askForNotifications,
  endFollowUps,
  notificationsAllowed,
  phoneReminders,
} from "./notifier";
import { useCardColors } from "./useCardColors";
import { useAlarmTicks } from "./use-alarm-ticks";

type RemindersContext = {
  // undefined until the person has picked
  choice: ReminderChoice | undefined;
  // undefined until the phone has said
  allowed: boolean | undefined;
  // undefined until the phone has said
  alarms: AlarmPermission | undefined;
  failed: boolean;
  allowAlarms: () => Promise<void>;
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
  const [alarms, setAlarmPermission] = useState<AlarmPermission>();
  const [failed, setFailed] = useState(false);
  const cardColors = useCardColors();
  useAlarmTicks(useCallback(() => setFailed(true), []));

  // It can be changed in the phone's settings while the app waits
  useEffect(() => {
    const check = () =>
      Promise.all([
        notificationsAllowed().then(setAllowed),
        alarmPermission().then(setAlarmPermission),
      ]).catch(() => setFailed(true));
    void check();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    return () => listener.remove();
  }, []);

  useEffect(() => {
    // Until the phone has said what it allows, what was set before stays
    if (!snapshot || allowed === undefined || alarms === undefined) return;
    const input = {
      records: snapshot.records,
      queue: snapshot.queue,
      userId,
      settings: snapshot.reminderSettings,
      deviceZone: browserTimezone(),
      now: new Date(),
    };
    const urgent = planAlarms({ ...input, limit: MAX_ALARMS });
    const notifies = choice === "on" && allowed;
    const reminders = notifies ? planReminders({ ...input, limit: MAX_SCHEDULED }) : null;
    let replaced = false;

    async function match() {
      let ok = true;
      const ringing = await setAlarms(alarms === "allowed" ? urgent : [], {
        colors: cardColors,
        followUp: notifies,
      }).catch(() => {
        ok = false;
        return new Set<string>();
      });
      if (replaced) return;
      const rung = rungItems({ ...input, now: new Date(Date.now() + JUST_RUNG_MS) });
      await endAlarms(rung).catch(() => {
        ok = false;
      });
      if (replaced) return;
      await phoneReminders.show(reminders ? notificationsFor(reminders, urgent, ringing) : []);
      if (replaced) return;
      await endFollowUps(notifies ? rung : new Set());
      if (!replaced) setFailed(!ok);
    }
    match().catch(() => setFailed(true));
    return () => {
      replaced = true;
    };
  }, [snapshot, userId, choice, allowed, alarms, cardColors]);

  // Signed out: the next person on this phone must not see them
  useEffect(
    () => () => {
      void phoneReminders.show([]).catch(() => undefined);
      void endFollowUps(new Set()).catch(() => undefined);
      void clearAlarms().catch(() => undefined);
    },
    []
  );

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

  async function allowAlarms() {
    try {
      setAlarmPermission(await askForAlarms());
    } catch {
      setFailed(true);
    }
  }

  const turnOff = () => pick("off");
  return (
    <Context value={{ choice, allowed, alarms, failed, allowAlarms, turnOn, turnOff }}>
      {children}
    </Context>
  );
}
