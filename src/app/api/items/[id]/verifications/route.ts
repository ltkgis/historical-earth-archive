import { randomUUID } from "node:crypto";
import { ensureDb, sql } from "@/lib/db";
import { getItem } from "@/lib/items";
import { rateLimit } from "@/lib/rate-limit";
import { cleanText, optionalNumber } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = rateLimit(request, "verify", 20, 60_000);
  if (limited) return limited;
  await ensureDb();
  const { id } = await context.params;
  const item = await getItem(id);
  if (!item || item.moderation_status !== "approved") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Invalid JSON" }, { status: 400 });
  const action = cleanText(body.action, 20);
  if (!["confirm", "adjust", "dispute"].includes(action)) {
    return Response.json({ error: "Action must be confirm, adjust, or dispute." }, { status: 400 });
  }
  const note = cleanText(body.note, 800);
  if ((action === "dispute" || action === "adjust") && !note) {
    return Response.json({ error: "Add an evidence note for adjust or dispute." }, { status: 400 });
  }
  await sql(
    `insert into verifications (id, media_item_id, action, note, suggested_lat, suggested_lon, suggested_heading_deg)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [
      randomUUID(),
      id,
      action,
      note || null,
      optionalNumber(body.suggested_lat, -90, 90),
      optionalNumber(body.suggested_lon, -180, 180),
      optionalNumber(body.suggested_heading_deg, 0, 359),
    ],
  );
  return Response.json({ ok: true });
}
