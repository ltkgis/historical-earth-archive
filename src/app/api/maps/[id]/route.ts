import { ensureDb, sql } from "@/lib/db";
import type { CustomMapPayload, CustomMapRecord, MapMode } from "@/lib/custom-maps";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await ensureDb();
  const { id } = await context.params;
  const rows = await sql<{
    id: string;
    title: string;
    subtitle: string | null;
    mode: MapMode;
    contributor_name: string;
    payload_json: string;
    created_at: string;
  }>(`select id, title, subtitle, mode, contributor_name, payload_json, created_at from custom_maps where id = $1`, [id]);
  const row = rows[0];
  if (!row) return Response.json({ error: "Map not found" }, { status: 404 });
  const record: CustomMapRecord = {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    mode: row.mode,
    contributor_name: row.contributor_name,
    payload: JSON.parse(row.payload_json) as CustomMapPayload,
    created_at: row.created_at,
  };
  return Response.json({ map: record });
}
