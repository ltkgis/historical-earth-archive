import { ensureDb } from "@/lib/db";
import { filterExportItems, toGpx } from "@/lib/export";
import { listApprovedItems } from "@/lib/items";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureDb();
  const gpx = toGpx(filterExportItems(await listApprovedItems(), new URL(request.url).searchParams));
  const download = new URL(request.url).searchParams.get("download") === "1";
  return new Response(gpx, {
    headers: {
      "content-type": "application/gpx+xml; charset=utf-8",
      "cache-control": "no-store",
      ...(download ? { "content-disposition": 'attachment; filename="earth-archive.gpx"' } : {}),
    },
  });
}
