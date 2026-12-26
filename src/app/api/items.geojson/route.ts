import { ensureDb } from "@/lib/db";
import { filterExportItems, requestOrigin, toGisFeature } from "@/lib/export";
import { listApprovedItems } from "@/lib/items";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureDb();
  const origin = requestOrigin(request);
  const items = filterExportItems(await listApprovedItems(), new URL(request.url).searchParams);
  const body = {
    type: "FeatureCollection",
    schema_version: "1.0",
    name: "Worldwide Historical Earth Photo & Film GIS Archive",
    features: items.filter((item) => item.lat !== null && item.lon !== null).map((item) => toGisFeature(item, origin)),
  };
  const download = new URL(request.url).searchParams.get("download") === "1";
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "content-type": "application/geo+json; charset=utf-8",
      "cache-control": "no-store",
      ...(download ? { "content-disposition": 'attachment; filename="earth-archive.geojson"' } : {}),
    },
  });
}
