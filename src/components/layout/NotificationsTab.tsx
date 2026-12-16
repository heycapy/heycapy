import { useState } from "react";
import { TextButton } from "@/components/ui/TextButton";
import { Toggle } from "@/components/ui/Toggle";
import { EMAIL_GUIDE_URL } from "@/constants";
import { Tab } from "@/components/ui/Tab";
import {
  LABEL,
  INPUT,
  SECTION,
  BOX,
  HINT,
  NOTIFICATION_SECTIONS,
  NO_CHANNEL_SECTION,
  type NotificationSection,
} from "./settings-constants";
import { NtfySettings } from "./NtfySettings";
import { PushSettings } from "./PushSettings";
import { QuietHoursSettings, type QuietHours } from "./QuietHoursSettings";
import { TelegramSettings } from "./TelegramSettings";
import { WebhookSettings } from "./WebhookSettings";
import { SmtpTestDialog } from "./SmtpTestDialog";
import { BucketDefaultsSettings } from "./BucketDefaultsSettings";
import type { NotificationDefaults } from "@heycapy/core/rules/schemas";

type NotificationsTabProps = {
  notificationsEmail: boolean;
  setNotificationsEmail: (v: boolean) => void;
  notificationEmailTo: string;
  setNotificationEmailTo: (v: string) => void;
  userEmail: string;
  smtpHost: string;
  setSmtpHost: (v: string) => void;
  smtpPort: string;
  setSmtpPort: (v: string) => void;
  smtpUser: string;
  setSmtpUser: (v: string) => void;
  smtpPass: string;
  setSmtpPass: (v: string) => void;
  smtpPassSaved: boolean;
  notificationsPush: boolean;
  setNotificationsPush: (v: boolean) => void;
  ntfyUrl: string;
  setNtfyUrl: (v: string) => void;
  ntfyTopic: string;
  setNtfyTopic: (v: string) => void;
  notificationsTelegram: boolean;
  setNotificationsTelegram: (v: boolean) => void;
  telegramChatId: string | null;
  telegramBotConfigured: boolean;
  onDisconnectTelegram: () => Promise<void>;
  onRecheckTelegram: () => Promise<void>;
  telegramActionPending: boolean;
  quietHours: QuietHours;
  setQuietHours: (v: QuietHours) => void;
  bucketDefaults: NotificationDefaults;
  setBucketDefaults: (v: NotificationDefaults) => void;
  workingChannels: NonNullable<NotificationDefaults["medium"]>;
  pending: boolean;
};

export function NotificationsTab({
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
  onDisconnectTelegram,
  onRecheckTelegram,
  telegramActionPending,
  quietHours,
  setQuietHours,
  bucketDefaults,
  setBucketDefaults,
  workingChannels,
  pending,
}: NotificationsTabProps) {
  const [testDialogOpen, setTestDialogOpen] = useState(false);
  const [smtpPassFocused, setSmtpPassFocused] = useState(false);
  const [section, setSection] = useState<NotificationSection>(() =>
    workingChannels.length === 0 ? NO_CHANNEL_SECTION : "reminders"
  );

  const effectiveDeliverTo = notificationEmailTo || userEmail;

  return (
    <div className="flex flex-col gap-3">
      <nav
        aria-label="notification settings"
        className="scrollbar-hide -mx-1 flex shrink-0 gap-0.5 overflow-x-auto"
      >
        {NOTIFICATION_SECTIONS.map((s) => (
          <Tab key={s} active={section === s} tone="muted" onClick={() => setSection(s)}>
            {s}
          </Tab>
        ))}
      </nav>
      <div hidden={section !== "reminders"} className="flex flex-col gap-3">
        <QuietHoursSettings value={quietHours} onChange={setQuietHours} pending={pending} />
        <BucketDefaultsSettings
          value={bucketDefaults}
          onChange={setBucketDefaults}
          workingChannels={workingChannels}
          pending={pending}
        />
      </div>
      <div hidden={section !== "email"} className={BOX}>
        <span className={SECTION}>email</span>
        <p className={HINT}>
          reminder emails go out through your own email account. gmail works with an app password ·{" "}
          <a
            href={EMAIL_GUIDE_URL}
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:text-foreground whitespace-nowrap underline"
          >
            how to set it up
          </a>
        </p>

        <div className="flex items-center justify-between">
          <label className={LABEL}>enabled</label>
          <Toggle
            label="email notifications"
            value={notificationsEmail}
            onChange={setNotificationsEmail}
            disabled={pending}
          />
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label className={LABEL}>host</label>
            <input
              type="text"
              value={smtpHost}
              onChange={(e) => setSmtpHost(e.target.value)}
              placeholder="smtp.gmail.com"
              disabled={pending}
              className={INPUT}
            />
          </div>
          <div className="flex gap-3">
            <div className="flex w-24 shrink-0 flex-col gap-1.5">
              <label className={LABEL}>port</label>
              <input
                type="text"
                inputMode="numeric"
                value={smtpPort}
                onChange={(e) => setSmtpPort(e.target.value)}
                placeholder="587"
                disabled={pending}
                className={INPUT}
              />
            </div>
            <div className="flex flex-1 flex-col gap-1.5">
              <label className={LABEL}>send from</label>
              <input
                type="text"
                value={smtpUser}
                onChange={(e) => setSmtpUser(e.target.value)}
                placeholder="you@gmail.com"
                disabled={pending}
                className={INPUT}
                autoComplete="off"
              />
            </div>
          </div>
          <p className="text-muted-foreground font-ui text-2xs -mt-1">
            port 587 = standard (gmail) · port 465 = ssl
          </p>
          <div className="flex flex-col gap-1.5">
            <label className={LABEL}>app password</label>
            <input
              type="password"
              value={smtpPassSaved && !smtpPass && !smtpPassFocused ? "••••••••" : smtpPass}
              onChange={(e) => setSmtpPass(e.target.value)}
              onFocus={() => {
                setSmtpPassFocused(true);
                if (smtpPassSaved && !smtpPass) setSmtpPass("");
              }}
              onBlur={() => setSmtpPassFocused(false)}
              placeholder="app password"
              disabled={pending}
              className={INPUT}
              autoComplete="new-password"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className={LABEL}>deliver to</label>
          <input
            type="text"
            value={notificationEmailTo}
            onChange={(e) => setNotificationEmailTo(e.target.value)}
            placeholder={userEmail}
            disabled={pending}
            className={INPUT}
          />
          <p className={HINT}>where notifications are sent · defaults to your account email</p>
        </div>

        <TextButton
          type="button"
          onClick={() => setTestDialogOpen(true)}
          disabled={pending || !smtpHost}
          className="self-start"
        >
          send test email
        </TextButton>
      </div>

      <div hidden={section !== "push"}>
        <PushSettings pending={pending} />
      </div>
      <div hidden={section !== "ntfy"}>
        <NtfySettings
          notificationsPush={notificationsPush}
          setNotificationsPush={setNotificationsPush}
          ntfyUrl={ntfyUrl}
          setNtfyUrl={setNtfyUrl}
          ntfyTopic={ntfyTopic}
          setNtfyTopic={setNtfyTopic}
          pending={pending}
        />
      </div>
      <div hidden={section !== "telegram"}>
        <TelegramSettings
          notificationsTelegram={notificationsTelegram}
          setNotificationsTelegram={setNotificationsTelegram}
          telegramChatId={telegramChatId}
          telegramBotConfigured={telegramBotConfigured}
          onDisconnectTelegram={onDisconnectTelegram}
          onRecheckTelegram={onRecheckTelegram}
          telegramActionPending={telegramActionPending}
          pending={pending}
        />
      </div>
      <div hidden={section !== "other apps"}>
        <WebhookSettings />
      </div>
      <SmtpTestDialog
        open={testDialogOpen}
        onClose={() => setTestDialogOpen(false)}
        from={smtpUser}
        defaultTo={effectiveDeliverTo}
        smtpHost={smtpHost}
        smtpPort={smtpPort}
        smtpUser={smtpUser}
        smtpPass={smtpPass || null}
      />
    </div>
  );
}
