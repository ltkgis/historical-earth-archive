import { loadBookReader } from "@/lib/book-reader";
import { ensureDb, sql } from "@/lib/db";
import { mapItem } from "@/lib/items";
import { rateLimit } from "@/lib/rate-limit";
import { isBookItem } from "@/lib/stories";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "book-reader", 20, 60_000);
  if (limited) return limited;
  const itemId = new URL(request.url).searchParams.get("item");
  if (!itemId) return Response.json({ error: "Missing book." }, { status: 400 });
  try {
    await ensureDb();
    const rows = await sql<Record<string, unknown>>(`select * from media_items where id = $1 and moderation_status = 'approved'`, [itemId]);
    if (!rows[0]) return Response.json({ error: "Book not found." }, { status: 404 });
    const item = mapItem(rows[0]);
    if (!isBookItem(item)) return Response.json({ error: "That item is not a book." }, { status: 400 });
    return Response.json(await loadBookReader(item));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Book reader unavailable";
    return Response.json({ error: message }, { status: 502 });
  }
}
