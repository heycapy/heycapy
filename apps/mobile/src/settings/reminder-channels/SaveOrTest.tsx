import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import type { TestTarget } from "./api";
import { useLoadedChannels } from "./ChannelsProvider";
import { TEST_SENT } from "./constants";

type SaveOrTestProps = {
  // Something typed that isn't saved yet, which goes first
  changed?: boolean;
  canSave?: boolean;
  onSave?: () => Promise<string | undefined>;
  // Left out while there is nothing to send to
  target?: TestTarget;
  children?: ReactNode;
};

type Said = { text: string; wrong: boolean };

export function SaveOrTest({
  changed = false,
  canSave = true,
  onSave,
  target,
  children,
}: SaveOrTestProps) {
  const { test } = useLoadedChannels();
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<Said>();

  async function run(what: () => Promise<string | undefined>, fine?: string) {
    setBusy(true);
    setSaid(undefined);
    const problem = await what();
    setBusy(false);
    if (problem) setSaid({ text: problem, wrong: true });
    else if (fine) setSaid({ text: fine, wrong: false });
  }

  return (
    <View style={styles.foot}>
      <View style={styles.buttons}>
        {changed && onSave ? (
          <TextButton
            label={busy ? "saving" : "save"}
            disabled={busy || !canSave}
            onPress={() => void run(onSave)}
          />
        ) : (
          target && (
            <TextButton
              label={busy ? "sending" : "send a test"}
              disabled={busy}
              onPress={() => void run(() => test(target), TEST_SENT)}
            />
          )
        )}
        {children}
      </View>
      {said && !(changed && !said.wrong) && (
        <Text
          size="small"
          color={said.wrong ? "destructive" : "mutedForeground"}
          accessibilityLiveRegion="polite"
        >
          {said.text}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  foot: { gap: 4 },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
});
