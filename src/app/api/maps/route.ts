import { randomUUID } from "node:crypto";
import { ensureDb, sql } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import type { CustomMapPayload, MapMode } from "@/lib/custom-maps";

export const dynamic = "force-dynamic";

const MODES: MapMode[] = ["regions", "pins", "choropleth"];

export async function GET(request: Request) {
  await ensureDb();
  const contributor = new URL(request.url).searchParams.get("contributor")?.trim();
  const rows = contributor
    ? await sql<{ id: string; title: string; subtitle: string | null; mode: MapMode; contributor_name: string; created_at: string }>(
        `select id, title, subtitle, mode, contributor_name, created_at from custom_maps where contributor_name = $1 order by created_at desc limit 40`,
        [contributor],
      )
    : await sql<{ id: string; title: string; subtitle: string | null; mode: MapMode; contributor_name: string; created_at: string }>(
        `select id, title, subtitle, mode, contributor_name, created_at from custom_maps order by created_at desc limit 40`,
      );
  return Response.json({ maps: rows });
}

export async function POST(request: Request) {
  const limited = rateLimit(request, "maps", 10, 60_000);
  if (limited) return limited;
  await ensureDb();
  try {
    const body = (await request.json()) as { title?: string; subtitle?: string; mode?: string; contributor_name?: string; payload?: CustomMapPayload };
    const title = String(body.title ?? "").trim();
    const contributor = String(body.contributor_name ?? "").trim();
    const mode = body.mode as MapMode;
    if (title.length < 2 || title.length > 120) throw new Error("Add a map title.");
    if (contributor.length < 2 || contributor.length > 80) throw new Error("Add a public credit name.");
    if (!MODES.includes(mode)) throw new Error("Choose a map mode.");
    if (!body.payload || typeof body.payload !== "object") throw new Error("Map data is missing.");
    const id = randomUUID();
    await sql(
      `insert into custom_maps (id, title, subtitle, mode, contributor_name, payload_json) values ($1,$2,$3,$4,$5,$6)`,
      [id, title, String(body.subtitle ?? "").trim() || null, mode, contributor, JSON.stringify(body.payload)],
    );
    return Response.json({ ok: true, id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save the map";
    return Response.json({ error: message }, { status: 400 });
  }
}
