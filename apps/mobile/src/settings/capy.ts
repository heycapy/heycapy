import {
  CapySettings,
  type CapySettingsPatch,
  type PersonalityTone,
} from "@heycapy/core/capy/settings";
import { request, type Result } from "@/server/request";
import { CUSTOM_LINES, TONE_LINES } from "./constants";

export function capyApi(server: string, token: string | undefined) {
  const url = `${server}/api/v1/settings/capy`;
  return {
    load: (): Promise<Result<CapySettings>> =>
      request({ url, method: "GET", token, answer: CapySettings }),
    change: (patch: CapySettingsPatch): Promise<Result<CapySettings>> =>
      request({ url, method: "PATCH", token, body: patch, answer: CapySettings }),
  };
}

type ChangesOptions = {
  saved: CapySettings;
  send: (patch: CapySettingsPatch) => Promise<Result<CapySettings>>;
  onShow: (settings: CapySettings) => void;
};

// Shows a change at once and sends them one by one. What the server answered last is shown when
// nothing is on its way, so a refused change goes back
export function createCapyChanges({ saved, send, onShow }: ChangesOptions) {
  let confirmed = saved;
  let shown = saved;
  let onTheWay = 0;
  let last: Promise<unknown> = Promise.resolve();

  function show(settings: CapySettings) {
    shown = settings;
    onShow(settings);
  }

  // Answers with what was wrong, if anything
  return function change(patch: CapySettingsPatch): Promise<string | undefined> {
    show({ ...shown, ...patch });
    onTheWay += 1;
    const sent = last.then(async () => {
      const result = await send(patch);
      onTheWay -= 1;
      if (result.ok) confirmed = result.value;
      if (onTheWay === 0) show(confirmed);
      return result.ok ? undefined : result.error;
    });
    last = sent;
    return sent;
  };
}

type Style = { tone: PersonalityTone; emoji: boolean; written: boolean };

export function capyLine({ tone, emoji, written }: Style): string {
  const line = tone === "custom" ? CUSTOM_LINES[written ? "saved" : "empty"] : TONE_LINES[tone];
  return emoji ? `${line.text} ${line.emoji}` : line.text;
}
