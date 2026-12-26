import { ensureDb, sql } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { mapItem } from "@/lib/items";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureDb();
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const queue = await sql<Record<string, unknown>>(
    `select q.*, m.title, m.contributor_name, m.image_url, m.lat, m.lon, m.license, m.moderation_status as item_status
     from moderation_queue q
     left join media_items m on m.id = q.media_item_id
     where q.status = 'pending'
     order by q.created_at asc`,
  );
  const pendingItems = await sql<Record<string, unknown>>(
    `select * from media_items where moderation_status = 'pending' order by created_at asc`,
  );
  return Response.json({
    queue,
    pending_items: pendingItems.map(mapItem),
  });
}
