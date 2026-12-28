import { chatMessagesOf, deleteChat } from "@/lib/ai/chat-store";
import { requireV1Session } from "@/lib/auth/v1-session";
import { Id, invalidRequest } from "@/lib/buckets/v1-call";
import { checkSyncRate } from "@/lib/sync/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;
  const id = Id.safeParse((await params).id);
  if (!id.success) return invalidRequest();

  const messages = await chatMessagesOf(session.userId, id.data);
  if (!messages) return Response.json({ error: "That chat is gone" }, { status: 404 });
  return Response.json({ messages }, { headers: { "cache-control": "no-store" } });
}

// Fine when it is already gone: that is what was asked for
export async function DELETE(request: Request, { params }: Context) {
  const [session, authErr] = await requireV1Session(request);
  if (authErr) return authErr;
  const limited = checkSyncRate("settings", session.userId);
  if (limited) return limited;
  const id = Id.safeParse((await params).id);
  if (!id.success) return invalidRequest();

  await deleteChat(session.userId, id.data);
  return new Response(null, { status: 204 });
}
