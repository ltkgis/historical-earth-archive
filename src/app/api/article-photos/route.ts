import { ensureDb, sql } from "@/lib/db";
import { photosForSubstack, photosForX } from "@/lib/article-photos";
import { rateLimit } from "@/lib/rate-limit";
import { mapItem } from "@/lib/items";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "article-photos", 12, 60_000);
  if (limited) return limited;
  try {
    const params = new URL(request.url).searchParams;
    const itemId = params.get("item");
    let url = params.get("url") ?? "";
    let stops: { name: string; lat: number; lng: number }[] = [];
    if (itemId) {
      await ensureDb();
      const rows = await sql<Record<string, unknown>>(`select * from media_items where id = $1 and moderation_status = 'approved'`, [itemId]);
      if (!rows[0]) throw new Error("Story not found");
      const item = mapItem(rows[0]);
      url = item.source_url ?? url;
      stops = item.related_places.map((place) => ({ name: place.name, lat: place.lat, lng: place.lng }));
      const stored = rows[0].article_photos_json;
      if (stored && !url.includes("substack.com")) {
        const photos = typeof stored === "string" ? JSON.parse(stored) : stored;
        if (Array.isArray(photos) && photos.length) return Response.json({ photos });
      }
    }
    try {
      const photos = url.includes("substack.com")
        ? await photosForSubstack(url, stops)
        : await photosForX(url, stops);
      return Response.json({ photos });
    } catch (error) {
      if (itemId) {
        const rows = await sql<Record<string, unknown>>(`select article_photos_json from media_items where id = $1`, [itemId]);
        const stored = rows[0]?.article_photos_json;
        const photos = typeof stored === "string" ? JSON.parse(stored) : stored;
        if (Array.isArray(photos) && photos.length) return Response.json({ photos });
      }
      throw error;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not locate article photos";
    return Response.json({ photos: [], error: message }, { status: 400 });
  }
}
