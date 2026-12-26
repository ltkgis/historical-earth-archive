import { ensureDb } from "@/lib/db";
import { listApprovedItems } from "@/lib/items";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureDb();
  const items = await listApprovedItems();
  return Response.json({ items });
}
