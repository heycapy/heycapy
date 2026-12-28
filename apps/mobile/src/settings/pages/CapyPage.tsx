import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import {
  PERSONALITY_TONES,
  type CapySettings,
  type CapySettingsPatch,
  type PersonalityTone,
} from "@heycapy/core/capy/settings";
import { showCapyButton, useCapyButton } from "@/capy/capy-button";
import { Capy } from "@/components/Capy";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";
import { capyLine } from "../capy";
import { NOT_SAVED, TONE_NAMES } from "../constants";
import { CustomStyle } from "../CustomStyle";
import { LoadProblem } from "../LoadProblem";
import { MenuRow } from "../MenuRow";
import { Rows } from "../Rows";
import { SwitchRow } from "../SwitchRow";
import { useCapySettings } from "../useCapySettings";

const CAPY_SIZE = 72;

export function CapyPage() {
  const { loaded, error, retry } = useCapySettings();
  const shown = useCapyButton();
  return (
    <>
      <SwitchRow label="show in the bottom bar" on={shown} onChange={showCapyButton} />
      {loaded && <CapyRows {...loaded} />}
      {!loaded && error && <LoadProblem error={error} onRetry={retry} />}
    </>
  );
}

type CapyRowsProps = {
  settings: CapySettings;
  change: (patch: CapySettingsPatch) => Promise<string | undefined>;
};

function CapyRows({ settings, change }: CapyRowsProps) {
  const { customPrompt, emoji } = settings;
  // Custom is picked but not saved: nothing is written yet, or it was refused
  const [writing, setWriting] = useState(false);
  const tone = writing ? "custom" : settings.tone;

  async function save(patch: CapySettingsPatch) {
    const problem = await change(patch);
    if (!problem) return;
    if (patch.tone === "custom") setWriting(true);
    Alert.alert(NOT_SAVED, problem);
  }

  function pick(next: PersonalityTone) {
    const empty = next === "custom" && customPrompt === "";
    setWriting(empty);
    if (!empty && next !== settings.tone) void save({ tone: next });
  }

  async function saveCustom(prompt: string) {
    setWriting(true);
    const problem = await change({ tone: "custom", customPrompt: prompt });
    if (!problem) setWriting(false);
    return problem;
  }

  return (
    <>
      <View style={styles.capy}>
        <Capy size={CAPY_SIZE} />
        <Text accessibilityLiveRegion="polite" style={styles.line}>
          {capyLine({ tone, emoji, written: customPrompt !== "" })}
        </Text>
      </View>
      <Rows>
        <View>
          <MenuRow
            label="tone"
            value={TONE_NAMES[tone]}
            choices={PERSONALITY_TONES.map((each) => ({
              label: TONE_NAMES[each],
              picked: each === tone,
              onPick: () => pick(each),
            }))}
          />
          {tone === "custom" && (
            <CustomStyle
              saved={settings.tone === "custom" ? customPrompt : undefined}
              written={customPrompt}
              onSave={saveCustom}
            />
          )}
        </View>
        <SwitchRow label="use emoji" on={emoji} onChange={(on) => void save({ emoji: on })} />
      </Rows>
    </>
  );
}

const styles = StyleSheet.create({
  capy: { flexDirection: "row", alignItems: "center", gap: SPACE.medium },
  line: { flex: 1 },
});
