import { randomUUID } from "node:crypto";
import { ensureDb, sql } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import type { CommunityEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

function blocked(text: string) {
  return /gathering place west/i.test(text) && /\d/.test(text);
}

export async function GET() {
  await ensureDb();
  const events = await sql<CommunityEvent>(
    `select id, title, starts_at, ends_at, lat, lon, venue, category, description, url, source
     from community_events
     order by starts_at asc`,
  );
  return Response.json({ events });
}

export async function POST(request: Request) {
  const limited = rateLimit(request, "events", 8, 60_000);
  if (limited) return limited;
  await ensureDb();
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const title = String(body.title ?? "").trim();
    const starts = String(body.starts_at ?? "").trim();
    const lat = Number(body.lat);
    const lon = Number(body.lon);
    const venue = String(body.venue ?? "").trim();
    const description = String(body.description ?? "").trim();
    const category = String(body.category ?? "community").trim() || "community";
    const url = String(body.url ?? "").trim();
    if (title.length < 3 || title.length > 140) throw new Error("Add a short event title.");
    if (!starts || Number.isNaN(Date.parse(starts))) throw new Error("Add a valid date and time.");
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error("Click the map to place the event.");
    if (blocked(`${title} ${venue} ${description}`)) throw new Error("Use the venue name only.");
    if (url && !/^https:\/\//i.test(url)) throw new Error("Event links must start with https://");
    const id = `evt-${randomUUID()}`;
    await sql(
      `insert into community_events (id, title, starts_at, ends_at, lat, lon, venue, category, description, url, source)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [id, title, new Date(starts).toISOString(), body.ends_at ? new Date(String(body.ends_at)).toISOString() : null, lat, lon, venue || null, category, description || null, url || null, "Community submission"],
    );
    return Response.json({ ok: true, id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save the event";
    return Response.json({ error: message }, { status: 400 });
  }
}
