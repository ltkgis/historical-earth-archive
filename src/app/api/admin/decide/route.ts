import { ensureDb, sql } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { cleanText } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  await ensureDb();
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Invalid JSON" }, { status: 400 });
  const queueId = cleanText(body.queue_id, 80);
  const decision = cleanText(body.decision, 20);
  if (!queueId || !["approve", "reject", "resolve", "remove"].includes(decision)) {
    return Response.json({ error: "Invalid decision" }, { status: 400 });
  }
  const rows = await sql<{ id: string; media_item_id: string | null; kind: string }>(
    "select id, media_item_id, kind from moderation_queue where id = $1 and status = 'pending'",
    [queueId],
  );
  const row = rows[0];
  if (!row) return Response.json({ error: "Queue item not found" }, { status: 404 });

  if (row.kind === "submission" && row.media_item_id) {
    if (decision === "approve") {
      await sql("update media_items set moderation_status = 'approved' where id = $1", [row.media_item_id]);
    } else if (decision === "reject") {
      await sql("update media_items set moderation_status = 'rejected' where id = $1", [row.media_item_id]);
    }
  }
  if (row.kind === "takedown" && row.media_item_id && decision === "remove") {
    await sql("update media_items set moderation_status = 'rejected' where id = $1", [row.media_item_id]);
  }
  const status = decision === "reject" ? "rejected" : "approved";
  await sql("update moderation_queue set status = $1, resolved_at = now() where id = $2", [
    decision === "resolve" ? "resolved" : status,
    queueId,
  ]);
  return Response.json({ ok: true });
}
