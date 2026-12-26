import { ensureDb } from "@/lib/db";
import { getItem, listVerifications } from "@/lib/items";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await ensureDb();
  const { id } = await context.params;
  const item = await getItem(id);
  if (!item || item.moderation_status !== "approved") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  const verifications = await listVerifications(id);
  return Response.json({ item, verifications });
}
