import { useEffect, useState } from "react";
import { TextButton } from "@/components/ui/TextButton";
import { getWebhooksAction } from "@/app/(app)/actions";
import type { OutgoingWebhook } from "@/lib/notifications/outgoing-webhooks";
import { chatWebhookApp } from "@/lib/notifications/webhook-app";
import { MAX_OUTGOING_WEBHOOKS } from "@/constants";
import { BOX, SECTION, HINT } from "./settings-constants";
import { WebhookForm } from "./WebhookForm";

function destination(url: string): string {
  const app = chatWebhookApp(url);
  if (app) return app;
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function WebhookSettings() {
  const [webhooks, setWebhooks] = useState<OutgoingWebhook[] | null>(null);
  const [open, setOpen] = useState<number | "new" | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getWebhooksAction().then((result) => {
      if (!cancelled && result.ok) setWebhooks(result.webhooks);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function saved(webhook: OutgoingWebhook) {
    setWebhooks((list) => {
      const rest = list ?? [];
      return rest.some((w) => w.id === webhook.id)
        ? rest.map((w) => (w.id === webhook.id ? webhook : w))
        : [...rest, webhook];
    });
    setOpen(webhook.id);
  }

  return (
    <div className={BOX}>
      <span className={SECTION}>other apps</span>
      <p className={HINT}>
        send notifications to discord, slack, home assistant, n8n or your own server with its
        webhook url · up to {MAX_OUTGOING_WEBHOOKS} · pick them per bucket under channels
      </p>
      {webhooks?.map((webhook) =>
        open === webhook.id ? (
          <WebhookForm
            key={webhook.id}
            webhook={webhook}
            onSaved={saved}
            onDeleted={() => {
              setWebhooks((list) => list?.filter((w) => w.id !== webhook.id) ?? null);
              setOpen((current) => (current === webhook.id ? null : current));
            }}
            onClose={() => setOpen(null)}
          />
        ) : (
          <div
            key={webhook.id}
            className="border-border flex items-center justify-between gap-3 border-b pb-2"
          >
            <div className="flex min-w-0 flex-col">
              <span className="font-ui truncate text-xs">{webhook.name}</span>
              <span className={`${HINT} truncate`}>
                {destination(webhook.url)}
                {webhook.isDefault && " · on by default"}
              </span>
            </div>
            <TextButton type="button" onClick={() => setOpen(webhook.id)}>
              edit
            </TextButton>
          </div>
        )
      )}
      {open === "new" && (
        <WebhookForm webhook={null} onSaved={saved} onClose={() => setOpen(null)} />
      )}
      {webhooks && open !== "new" && webhooks.length < MAX_OUTGOING_WEBHOOKS && (
        <TextButton type="button" onClick={() => setOpen("new")} className="self-start">
          add app +
        </TextButton>
      )}
    </div>
  );
}
