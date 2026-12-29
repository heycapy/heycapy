import {
  createContext,
  use,
  useCallback,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { Alert } from "react-native";
import type { ChannelSetup, ChannelSetupPatch } from "@heycapy/core/reminders/settings";
import type { Result } from "@/server/request";
import { useServerCall, type ServerCall } from "@/server/useServerCall";
import { useSync } from "@/sync/SyncProvider";
import { NOT_SAVED } from "../constants";
import { channelCalls, type TestTarget } from "./api";
import { withSwitches } from "./setup";

function useChannels() {
  const call = useServerCall();
  const { refresh } = useSync();
  const [loaded, setLoaded] = useState<Result<ChannelSetup>>();
  // Which of the other apps is open, undefined for a new one
  const [app, setApp] = useState<number>();
  const setup = loaded?.ok ? loaded.value : undefined;

  // One that fails leaves what is there
  const reload = useCallback(async () => {
    setLoaded((now) => (now?.ok ? now : undefined));
    const result = await call(channelCalls.load);
    setLoaded((now) => (result.ok || !now?.ok ? result : now));
  }, [call]);

  useEffect(() => {
    let left = false;
    void call(channelCalls.load).then((result) => {
      if (!left) setLoaded(result);
    });
    return () => {
      left = true;
    };
  }, [call]);

  // Answers with what was wrong, if anything
  async function save(what: ServerCall<ChannelSetup>): Promise<string | undefined> {
    const result = await call(what);
    if (!result.ok) return result.error;
    setLoaded(result);
    // Which channels are in use comes with the sync too
    void refresh();
  }

  return {
    setup,
    error: loaded && !loaded.ok ? loaded.error : undefined,
    app,
    setApp,
    reload,
    save,
    async turn(patch: ChannelSetupPatch) {
      if (!setup) return;
      setLoaded({ ok: true, value: withSwitches(setup, patch) });
      const problem = await save(channelCalls.change(patch));
      if (!problem) return;
      setLoaded({ ok: true, value: setup });
      void reload();
      Alert.alert(NOT_SAVED, problem);
    },
    async test(target: TestTarget): Promise<string | undefined> {
      const result = await call(channelCalls.test(target));
      return result.ok ? undefined : result.error;
    },
    telegramLink: () => call(channelCalls.telegramLink),
  };
}

type Channels = ReturnType<typeof useChannels>;
const Context = createContext<Channels | null>(null);

export function useLoadedChannels(): Channels {
  const value = use(Context);
  if (!value) throw new Error("useLoadedChannels needs a ChannelsProvider above it");
  return value;
}

// Kept while going between the pages of the channels
export function ChannelsProvider({ children }: PropsWithChildren) {
  return <Context value={useChannels()}>{children}</Context>;
}
