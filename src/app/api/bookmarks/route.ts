import { randomUUID } from "node:crypto";
import { getIdentity } from "../../../../cursor/identity";
import { ensureDb, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

async function ownerId(request: Request): Promise<string | null> {
  const identity = await getIdentity(request);
  if (!identity.verified) return null;
  return identity.sub;
}

export async function GET(request: Request) {
  await ensureDb();
  const owner = await ownerId(request);
  if (!owner) return Response.json({ items: [], views: [] }, { headers: { "cache-control": "private, no-store" } });
  const rows = await sql<Record<string, unknown>>(
    "select id, kind, item_id, label, view_json, created_at from bookmarks where owner_id = $1 order by created_at desc",
    [owner],
  );
  return Response.json(
    {
      items: rows.filter((row) => row.kind === "item"),
      views: rows.filter((row) => row.kind === "view"),
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  await ensureDb();
  const owner = await ownerId(request);
  if (!owner) return Response.json({ error: "Sign in to save bookmarks to your account." }, { status: 401 });
  const body = (await request.json()) as {
    kind?: unknown;
    item_id?: unknown;
    label?: unknown;
    view?: unknown;
  };
  const kind = body.kind === "view" ? "view" : "item";
  const itemId = typeof body.item_id === "string" ? body.item_id : null;
  const label = typeof body.label === "string" ? body.label.slice(0, 180) : null;
  if (kind === "item" && !itemId) {
    return Response.json({ error: "Choose an archive item to bookmark." }, { status: 400 });
  }
  if (kind === "item" && itemId) {
    const existing = await sql<{ id: string }>(
      "select id from bookmarks where owner_id = $1 and kind = 'item' and item_id = $2",
      [owner, itemId],
    );
    if (existing[0]) return Response.json({ ok: true, id: existing[0].id });
  }
  const id = randomUUID();
  await sql(
    `insert into bookmarks (id, owner_id, kind, item_id, label, view_json)
     values ($1, $2, $3, $4, $5, $6::jsonb)`,
    [id, owner, kind, itemId, label, body.view ? JSON.stringify(body.view) : null],
  );
  return Response.json({ ok: true, id });
}

export async function DELETE(request: Request) {
  await ensureDb();
  const owner = await ownerId(request);
  if (!owner) return Response.json({ error: "Sign in to change saved bookmarks." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "Missing bookmark id." }, { status: 400 });
  await sql("delete from bookmarks where id = $1 and owner_id = $2", [id, owner]);
  return Response.json({ ok: true });
}
