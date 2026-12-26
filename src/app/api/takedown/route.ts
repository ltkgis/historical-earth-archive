import { randomUUID } from "node:crypto";
import { ensureDb, sql } from "@/lib/db";
import { getItem } from "@/lib/items";
import { rateLimit } from "@/lib/rate-limit";
import { cleanText } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = rateLimit(request, "takedown", 10, 60_000);
  if (limited) return limited;
  await ensureDb();
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Invalid JSON" }, { status: 400 });
  const id = cleanText(body.media_item_id, 80);
  const note = cleanText(body.note, 1200);
  if (!id || !note) return Response.json({ error: "Item and evidence note are required." }, { status: 400 });
  const item = await getItem(id);
  if (!item || item.moderation_status !== "approved") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  await sql(
    `insert into moderation_queue (id, media_item_id, kind, status, reason, reporter_note)
     values ($1, $2, 'takedown', 'pending', $3, $4)`,
    [randomUUID(), id, "Copyright or takedown report", note],
  );
  return Response.json({ ok: true });
}
