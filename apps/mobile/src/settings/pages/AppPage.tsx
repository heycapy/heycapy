import { useState } from "react";
import { Alert, Pressable } from "react-native";
import type { ChannelApp } from "@heycapy/core/reminders/settings";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import { FormRow } from "@/item-form/FormRow";
import { channelCalls, type AppDraft } from "../reminder-channels/api";
import { AppSecret } from "../reminder-channels/AppSecret";
import { useLoadedChannels } from "../reminder-channels/ChannelsProvider";
import { ADDRESS_MAX_LENGTH, APP_NAME_MAX_LENGTH } from "../reminder-channels/constants";
import { SaveOrTest } from "../reminder-channels/SaveOrTest";
import { ROW } from "../row";
import { Rows } from "../Rows";
import { NOT_SAVED } from "../constants";
import type { PageProps } from "../Settings";
import { SwitchRow } from "../SwitchRow";

const NEW_APP: AppDraft = { name: "", url: "", on: true };

export function AppPage({ onPage }: PageProps) {
  const { setup, app } = useLoadedChannels();
  const saved = setup?.apps.find(({ id }) => id === app);
  return <AppForm saved={saved} onLeave={() => onPage("other apps")} />;
}

function AppForm({ saved, onLeave }: { saved: ChannelApp | undefined; onLeave: () => void }) {
  const { save } = useLoadedChannels();
  const { name: savedName, url: savedUrl, on: savedOn } = saved ?? NEW_APP;
  const [draft, setDraft] = useState<AppDraft>({ name: savedName, url: savedUrl, on: savedOn });
  const set = (patch: Partial<AppDraft>) => setDraft((before) => ({ ...before, ...patch }));
  const { name, url, on } = draft;
  const changed = name.trim() !== savedName || url.trim() !== savedUrl || on !== savedOn;

  async function saveApp() {
    const problem = await save(channelCalls.saveApp(saved?.id, draft));
    if (!problem && !saved) onLeave();
    return problem;
  }

  async function remove(id: number) {
    const problem = await save(channelCalls.removeApp(id));
    if (problem) Alert.alert(NOT_SAVED, problem);
    else onLeave();
  }

  return (
    <>
      <FormRow label="name">
        <TextField
          label="name"
          value={name}
          placeholder="work slack"
          maxLength={APP_NAME_MAX_LENGTH}
          autoCapitalize="none"
          autoComplete="off"
          onChangeText={(next) => set({ name: next })}
        />
      </FormRow>
      <FormRow label="webhook address">
        <TextField
          label="webhook address"
          value={url}
          placeholder="https://"
          maxLength={ADDRESS_MAX_LENGTH}
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          onChangeText={(next) => set({ url: next })}
        />
      </FormRow>
      {saved?.chat && !changed && (
        <Text size="small" color="mutedForeground">
          sent as a normal {saved.chat} message.
        </Text>
      )}
      <Rows>
        <SwitchRow label="send reminders here" on={on} onChange={(next) => set({ on: next })} />
      </Rows>
      <SaveOrTest
        changed={changed}
        canSave={name.trim() !== "" && url.trim() !== ""}
        onSave={saveApp}
        target={saved && { app: saved.id }}
      />
      {saved && !saved.chat && !changed && <AppSecret app={saved.id} />}
      {saved && (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            Alert.alert(`remove ${saved.name}?`, undefined, [
              { text: "cancel", style: "cancel" },
              { text: "remove", style: "destructive", onPress: () => void remove(saved.id) },
            ])
          }
          style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
        >
          <Text color="destructive">remove app</Text>
        </Pressable>
      )}
    </>
  );
}
