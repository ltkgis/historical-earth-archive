import { ensureDb } from "@/lib/db";
import { requestOrigin, toKml } from "@/lib/export";
import { listApprovedItems } from "@/lib/items";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureDb();
  const kml = toKml(await listApprovedItems(), requestOrigin(request));
  const download = new URL(request.url).searchParams.get("download") === "1";
  return new Response(kml, {
    headers: {
      "content-type": "application/vnd.google-earth.kml+xml; charset=utf-8",
      "cache-control": "no-store",
      ...(download ? { "content-disposition": 'attachment; filename="earth-archive.kml"' } : {}),
    },
  });
}
