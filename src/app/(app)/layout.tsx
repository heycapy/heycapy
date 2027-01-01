import { redirect } from "next/navigation";
import { eq, isNull, or } from "drizzle-orm";
import { isAdmin } from "@/lib/auth/admin";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { templates, users } from "@/lib/db/schema";
import { AppShell } from "@/components/layout/AppShell";
import { getChannelFailures } from "@/lib/notifications/failures";
import { getChannelSettings, workingChannels } from "@/lib/notifications/channels";
import { CreateBucketModal } from "@/components/buckets/CreateBucketModal";
import { feedbackConfigured } from "@/lib/feedback";
import { LATEST_RELEASE } from "@/lib/whats-new/constants";
import { syncGuide } from "@/lib/guide/guide";
import { keybindsFor } from "@/lib/keybinds/load";
import { publicAppUrl } from "@/lib/app-url";
import type { ReactNode } from "react";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const guide = await syncGuide(session.userId);
  const [rawTemplates, user, failures, channelSettings, keybinds] = await Promise.all([
    db
      .select()
      .from(templates)
      .where(or(isNull(templates.userId), eq(templates.userId, session.userId))),
    db.query.users.findFirst({ where: eq(users.id, session.userId) }),
    getChannelFailures(session.userId),
    getChannelSettings(session.userId),
    keybindsFor(session.userId),
  ]);

  const seen = new Set<string>();
  const templateList = rawTemplates.filter((t) => {
    if (seen.has(t.name)) return false;
    seen.add(t.name);
    return true;
  });

  return (
    <div className="flex h-full flex-col">
      <AppShell
        email={user?.email ?? ""}
        userId={session.userId}
        username={user?.username ?? null}
        avatar={user?.avatar ?? null}
        isAdmin={isAdmin(session.email)}
        feedbackEnabled={feedbackConfigured()}
        unseenRelease={!!user && user.lastSeenRelease !== LATEST_RELEASE}
        lookPicked={user?.lookPicked ?? true}
        guide={guide}
        appUrl={publicAppUrl()}
        keybinds={keybinds}
        failures={failures}
        hasWorkingChannel={
          !!channelSettings &&
          (workingChannels(channelSettings).length > 0 || channelSettings.webhooks.length > 0)
        }
      >
        {children}
      </AppShell>
      <CreateBucketModal templates={templateList} />
    </div>
  );
}
