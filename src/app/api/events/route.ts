import { randomUUID } from "node:crypto";
import { ensureDb, sql } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { loadRokuEvents, normalizeCommunityEvent } from "@/lib/roku-events";
import { isBlockedPlace } from "@/lib/event-places";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureDb();
  const rows = await sql<{
    id: string;
    title: string;
    starts_at: string | Date;
    ends_at: string | Date | null;
    lat: number;
    lon: number;
    venue: string | null;
    category: string | null;
    description: string | null;
    url: string | null;
    source: string | null;
  }>(
    `select id, title, starts_at, ends_at, lat, lon, venue, category, description, url, source
     from community_events
     where source = 'Community submission'
     order by starts_at asc`,
  );
  const community = rows.flatMap((row) => {
    const normalized = normalizeCommunityEvent({
      ...row,
      starts_at: new Date(row.starts_at).toISOString(),
      ends_at: row.ends_at ? new Date(row.ends_at).toISOString() : null,
    });
    return normalized ? [normalized] : [];
  });
  const events = [...loadRokuEvents(), ...community].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  return Response.json({ schema: 1, events });
}

export async function POST(request: Request) {
  const limited = rateLimit(request, "events", 4, 60_000);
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
    const category = String(body.category ?? "other").trim() || "other";
    const url = String(body.url ?? "").trim();
    if (title.length < 3 || title.length > 140) throw new Error("Add a short event title.");
    if (!starts || Number.isNaN(Date.parse(starts))) throw new Error("Add a valid date and time.");
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error("Click the map to place the event.");
    if (isBlockedPlace(`${title} ${venue} ${description}`)) throw new Error("Use a public venue name only.");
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
