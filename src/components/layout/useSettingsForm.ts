import { useCallback, useEffect, useState, useTransition } from "react";
import { getUserSettingsAction, disconnectTelegramAction } from "@/app/(app)/actions";
import type { AvatarDraft } from "@/components/avatar/AvatarEditor";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";
import { normalizeUsername } from "@/lib/account/username-rules";
import type { userSettings } from "@/lib/db/schema";
import { NotificationDefaults } from "@heycapy/core/rules/schemas";
import { useAISettings } from "./useAISettings";
import { useSettingsSave } from "./useSettingsSave";
import type { QuietHours } from "./QuietHoursSettings";
import { useUnsavedChanges } from "./UnsavedChanges";
import { DEFAULT_QUIET_FROM, DEFAULT_QUIET_TO, type UserTone } from "./settings-constants";

type Settings = typeof userSettings.$inferSelect;

// Everything in tweaks that waits for its save button, loaded again each time tweaks opens
export function useSettingsForm(open: boolean, onClose: () => void) {
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const [personalityTone, setPersonalityTone] = useState<UserTone>("chill");
  const [personalityEmoji, setPersonalityEmoji] = useState(true);
  const [personalityCustomPrompt, setPersonalityCustomPrompt] = useState("");

  const ai = useAISettings();
  const populateAI = ai.populate;

  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);

  const [notificationsEmail, setNotificationsEmail] = useState(true);
  const [notificationEmailTo, setNotificationEmailTo] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [username, setUsername] = useState<string | null>(null);
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("");
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [smtpPassSaved, setSmtpPassSaved] = useState(false);
  const [notificationsPush, setNotificationsPush] = useState(true);
  const [ntfyUrl, setNtfyUrl] = useState("");
  const [ntfyTopic, setNtfyTopic] = useState("");
  const [notificationsTelegram, setNotificationsTelegram] = useState(false);
  const [telegramChatId, setTelegramChatId] = useState<string | null>(null);
  const [telegramBotConfigured, setTelegramBotConfigured] = useState(false);
  const [telegramActionPending, startTelegramTransition] = useTransition();
  const [quietHours, setQuietHours] = useState<QuietHours>({
    enabled: false,
    from: DEFAULT_QUIET_FROM,
    to: DEFAULT_QUIET_TO,
  });
  const [bucketDefaults, setBucketDefaults] = useState(() => NotificationDefaults.parse({}));
  const [workingChannels, setWorkingChannels] = useState<
    NonNullable<NotificationDefaults["medium"]>
  >([]);
  const [reloads, setReloads] = useState(0);
  const [confirmClose, setConfirmClose] = useState(false);
  const [avatarDraft, setAvatarDraft] = useState<AvatarDraft>(null);
  const [usernameDraft, setUsernameDraft] = useState<string | null>(null);
  const unsaved = useUnsavedChanges(loaded ? JSON.stringify(formValues()) : null);
  const resetUnsaved = unsaved.reset;

  function populate(s: Settings) {
    setPersonalityTone(s.personalityTone as UserTone);
    setPersonalityEmoji(s.personalityEmoji);
    setPersonalityCustomPrompt(s.personalityCustomPrompt ?? "");
    setTimezone(
      s.timezone !== "UTC" ? s.timezone : Intl.DateTimeFormat().resolvedOptions().timeZone
    );
    setNotificationsEmail(s.notificationsEmail);
    setNotificationEmailTo(s.notificationEmailTo ?? "");
    setSmtpHost(s.smtpHost ?? "");
    setSmtpPort(s.smtpPort !== null ? String(s.smtpPort) : "");
    setSmtpUser(s.smtpUser ?? "");
    setSmtpPass(""); // write-only — never populated from server
    setNotificationsPush(s.notificationsPush);
    setNtfyUrl(s.ntfyUrl ?? "");
    setNtfyTopic(s.ntfyTopic ?? "");
    setNotificationsTelegram(s.notificationsTelegram);
    setTelegramChatId(s.telegramChatId ?? null);
    setQuietHours({
      enabled: s.quietHoursFrom !== null,
      from: s.quietHoursFrom ?? DEFAULT_QUIET_FROM,
      to: s.quietHoursTo ?? DEFAULT_QUIET_TO,
    });
  }

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => {
      setError("");
      setLoaded(false);
      setLoadFailed(false);
      resetUnsaved();
      setAvatarDraft(null);
      setUsernameDraft(null);
      setConfirmClose(false);
      setTelegramBotConfigured(false);
      getUserSettingsAction().then(
        (result) => {
          if (result.ok) {
            populate(result.settings);
            populateAI(result.settings, result.hosted, result.aiKeys, result.transcriptionKey);
            setUserEmail(result.userEmail);
            setUsername(result.username);
            setSmtpPassSaved(result.smtpPassSaved);
            setTelegramBotConfigured(result.telegramBotConfigured);
            setBucketDefaults(result.notificationDefaults);
            setWorkingChannels(result.workingChannels);
            if (!result.settings.notificationEmailTo) {
              setNotificationEmailTo(result.userEmail);
            }
          }
          setLoaded(true);
        },
        () => setLoadFailed(true)
      );
    }, 0);
    return () => clearTimeout(id);
  }, [open, populateAI, reloads, resetUnsaved]);

  async function handleDisconnectTelegram() {
    startTelegramTransition(async () => {
      await disconnectTelegramAction();
      setTelegramChatId(null);
      setNotificationsTelegram(false);
      unsaved.keepSaved({ notificationsTelegram: false });
    });
  }

  async function handleRecheckTelegram() {
    startTelegramTransition(async () => {
      const result = await getUserSettingsAction();
      if (result.ok) {
        setTelegramChatId(result.settings.telegramChatId ?? null);
        setNotificationsTelegram(result.settings.notificationsTelegram);
        unsaved.keepSaved({ notificationsTelegram: result.settings.notificationsTelegram });
      }
    });
  }

  function formValues() {
    const parsedPort = smtpPort ? parseInt(smtpPort, 10) : null;
    return {
      personalityTone,
      personalityEmoji,
      personalityCustomPrompt: personalityCustomPrompt || null,
      timezone: timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      ...ai.payload(),
      notificationsEmail,
      notificationEmailTo: notificationEmailTo || null,
      emailProvider: smtpHost ? "smtp" : null,
      smtpHost: smtpHost || null,
      smtpPort: parsedPort && !isNaN(parsedPort) ? parsedPort : null,
      smtpUser: smtpUser || null,
      smtpPass: smtpPass || null,
      smtpFrom: smtpUser || null,
      notificationsPush,
      ntfyUrl: ntfyUrl || null,
      ntfyTopic: ntfyTopic || null,
      notificationsTelegram,
      quietHoursFrom: quietHours.enabled ? quietHours.from : null,
      quietHoursTo: quietHours.enabled ? quietHours.to : null,
      notificationDefaults: bucketDefaults,
    };
  }

  const usernameUnsaved =
    usernameDraft !== null && normalizeUsername(usernameDraft) !== (username ?? "");

  const needsConfirm = unsaved.dirty || !!avatarDraft || usernameUnsaved;
  const askToConfirm = useCallback(() => setConfirmClose(true), []);

  function requestClose() {
    if (needsConfirm) setConfirmClose(true);
    else onClose();
  }

  useLeaveGuard(open, needsConfirm, askToConfirm);

  function discard() {
    setReloads((n) => n + 1);
  }

  const { pending, save: handleSave } = useSettingsSave({
    formValues,
    avatarDraft,
    setError,
    onSaved: onClose,
    onFailed: () => setConfirmClose(false),
  });

  return {
    load: { loaded, failed: loadFailed, retry: discard },
    error,
    pending,
    dirty: unsaved.dirty,
    save: handleSave,
    discard,
    requestClose,
    confirming: confirmClose,
    keepEditing: () => setConfirmClose(false),
    usernameUnsaved,
    ai,
    channels: {
      notificationsEmail,
      setNotificationsEmail,
      notificationEmailTo,
      setNotificationEmailTo,
      userEmail,
      smtpHost,
      setSmtpHost,
      smtpPort,
      setSmtpPort,
      smtpUser,
      setSmtpUser,
      smtpPass,
      setSmtpPass,
      smtpPassSaved,
      notificationsPush,
      setNotificationsPush,
      ntfyUrl,
      setNtfyUrl,
      ntfyTopic,
      setNtfyTopic,
      notificationsTelegram,
      setNotificationsTelegram,
      telegramChatId,
      telegramBotConfigured,
      onDisconnectTelegram: handleDisconnectTelegram,
      onRecheckTelegram: handleRecheckTelegram,
      telegramActionPending,
      quietHours,
      setQuietHours,
      bucketDefaults,
      setBucketDefaults,
      workingChannels,
      pending,
    },
    personality: {
      personalityTone,
      setPersonalityTone,
      personalityCustomPrompt,
      setPersonalityCustomPrompt,
      personalityEmoji,
      setPersonalityEmoji,
      pending,
    },
    account: {
      email: userEmail,
      username,
      usernameDraft,
      onUsernameDraft: setUsernameDraft,
      onUsernameSaved: setUsername,
      avatarDraft,
      onAvatarDraft: setAvatarDraft,
      timezone,
      onTimezone: setTimezone,
      saving: pending,
    },
  };
}
