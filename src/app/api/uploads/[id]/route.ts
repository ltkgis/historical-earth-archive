import { ensureDb, sql } from "@/lib/db";
import { cookieIsAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  await ensureDb();
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const approved = await sql<{ n: string }>(
    `select count(*)::text as n from media_items
     where (image_url = $1 or video_url = $1) and moderation_status = 'approved'`,
    [`/api/uploads/${id}`],
  );
  const admin = await cookieIsAdmin(request.headers.get("cookie"));
  if (Number(approved[0]?.n ?? 0) === 0 && !admin) {
    return new Response("Not found", { status: 404 });
  }
  const rows = await sql<{ content_type: string; bytes: Buffer | Uint8Array }>(
    "select content_type, bytes from media_uploads where id = $1",
    [id],
  );
  const row = rows[0];
  if (!row) return new Response("Not found", { status: 404 });
  const bytes = Buffer.isBuffer(row.bytes) ? new Uint8Array(row.bytes) : new Uint8Array(row.bytes);
  return new Response(bytes, {
    headers: {
      "content-type": row.content_type,
      "cache-control": "private, max-age=3600",
      "x-content-type-options": "nosniff",
    },
  });
}
