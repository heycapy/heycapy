import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import type { ChannelSetup } from "@heycapy/core/reminders/settings";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import { FormRow } from "@/item-form/FormRow";
import { SPACE } from "@/theme/constants";
import { OpenRow } from "../OpenRow";
import { channelCalls } from "../reminder-channels/api";
import { useLoadedChannels } from "../reminder-channels/ChannelsProvider";
import { ADDRESS_MAX_LENGTH, CHANNEL_NOTES, EMAIL_GUIDE_URL } from "../reminder-channels/constants";
import { SaveOrTest } from "../reminder-channels/SaveOrTest";
import {
  emailDraft,
  emailPatch,
  isEmailChanged,
  type EmailDraft,
} from "../reminder-channels/setup";
import { Rows } from "../Rows";
import { SwitchRow } from "../SwitchRow";

const PLAIN = {
  autoCapitalize: "none",
  autoCorrect: false,
  maxLength: ADDRESS_MAX_LENGTH,
} as const;

export function EmailPage() {
  const { setup } = useLoadedChannels();
  return setup ? <EmailForm email={setup.email} /> : null;
}

function EmailForm({ email }: { email: ChannelSetup["email"] }) {
  const { save, turn } = useLoadedChannels();
  const [draft, setDraft] = useState(() => emailDraft(email));
  const [showServer, setShowServer] = useState(false);
  const set = (patch: Partial<EmailDraft>) => setDraft((before) => ({ ...before, ...patch }));

  async function saveDraft() {
    const problem = await save(channelCalls.change({ email: emailPatch(draft) }));
    if (!problem) set({ password: "" });
    return problem;
  }

  return (
    <>
      <View style={styles.note}>
        <Text color="mutedForeground">{CHANNEL_NOTES.email}</Text>
        <TextButton
          label="get an app password"
          tone="quiet"
          onPress={() => void Linking.openURL(EMAIL_GUIDE_URL)}
        />
      </View>
      {email.ready && (
        <Rows>
          <SwitchRow
            label="send reminders here"
            on={email.on}
            onChange={(on) => void turn({ email: { on } })}
          />
        </Rows>
      )}
      <FormRow label="send from">
        <TextField
          {...PLAIN}
          label="send from"
          value={draft.from}
          placeholder="you@gmail.com"
          keyboardType="email-address"
          autoComplete="email"
          onChangeText={(from) => set({ from })}
        />
      </FormRow>
      <FormRow label="app password">
        <TextField
          {...PLAIN}
          label="app password"
          value={draft.password}
          placeholder={
            email.passwordSaved ? "saved, type to replace it" : "not your usual password"
          }
          secureTextEntry
          autoComplete="off"
          textContentType="oneTimeCode"
          onChangeText={(password) => set({ password })}
        />
      </FormRow>
      <FormRow label="deliver to">
        <TextField
          {...PLAIN}
          label="deliver to"
          value={draft.to}
          placeholder={email.account}
          keyboardType="email-address"
          autoComplete="email"
          onChangeText={(to) => set({ to })}
        />
      </FormRow>
      {showServer ? (
        <FormRow label="mail server and port">
          <View style={styles.server}>
            <TextField
              {...PLAIN}
              label="mail server"
              value={draft.server}
              keyboardType="url"
              autoComplete="off"
              onChangeText={(server) => set({ server })}
              style={styles.host}
            />
            <TextField
              label="port"
              value={draft.port}
              keyboardType="number-pad"
              maxLength={5}
              onChangeText={(port) => set({ port })}
              style={styles.port}
            />
          </View>
        </FormRow>
      ) : (
        <OpenRow label="mail server" value={draft.server} onPress={() => setShowServer(true)} />
      )}
      <SaveOrTest
        changed={isEmailChanged(email, draft)}
        canSave={draft.server.trim() !== "" && draft.from.trim() !== ""}
        onSave={saveDraft}
        target={email.ready ? { channel: "email" } : undefined}
      />
    </>
  );
}

const styles = StyleSheet.create({
  note: { alignItems: "flex-start", gap: 4 },
  server: { flexDirection: "row", gap: SPACE.small },
  host: { flex: 1, minWidth: 0 },
  port: { width: 88 },
});
