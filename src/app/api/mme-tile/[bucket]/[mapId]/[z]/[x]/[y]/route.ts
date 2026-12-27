import { findMmeMap, isMmeBucket, mmeTileUrl } from "@/lib/mme-orthomosaics";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const TILE_HEADERS = {
  "Cache-Control": "public, max-age=86400",
  "Access-Control-Allow-Origin": "*",
};

function tileNumber(raw: string) {
  const value = raw.endsWith(".png") ? raw.slice(0, -4) : raw;
  if (!/^\d+$/.test(value)) return null;
  return Number(value);
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      ...TILE_HEADERS,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

export async function GET(request: Request, context: { params: Promise<{ bucket: string; mapId: string; z: string; x: string; y: string }> }) {
  const limited = rateLimit(request, "mme-tile", 800, 60_000);
  if (limited) return limited;
  const params = await context.params;
  const bucket = decodeURIComponent(params.bucket);
  const mapId = decodeURIComponent(params.mapId);
  const z = tileNumber(params.z);
  const x = tileNumber(params.x);
  const y = tileNumber(params.y);
  if (!isMmeBucket(bucket) || z === null || x === null || y === null) {
    return Response.json({ error: "Unknown orthomosaic tile." }, { status: 400, headers: TILE_HEADERS });
  }
  if (z < 0 || z > 23) return Response.json({ error: "Unknown orthomosaic tile." }, { status: 400, headers: TILE_HEADERS });
  const limit = 2 ** z;
  if (x < 0 || y < 0 || x >= limit || y >= limit) {
    return Response.json({ error: "Unknown orthomosaic tile." }, { status: 400, headers: TILE_HEADERS });
  }
  const map = await findMmeMap(mapId);
  const layer = new URL(request.url).searchParams.get("layer") === "dem" ? "dem" : "rgb";
  const bucketOk = map && (layer === "dem" ? map.has_dem && (map.dem_bucket === bucket || map.tile_bucket === bucket) : map.tile_bucket === bucket);
  if (!map || !bucketOk) {
    return Response.json({ error: "Unknown orthomosaic tile." }, { status: 404, headers: TILE_HEADERS });
  }
  const upstream = await fetch(mmeTileUrl(bucket, mapId, z, x, y, layer), {
    headers: { "User-Agent": "HistoricalEarthArchive/1.0 (orthomosaic tile proxy)" },
    signal: AbortSignal.timeout(12000),
  });
  if (!upstream.ok) {
    return new Response(null, { status: upstream.status === 404 ? 404 : 502, headers: TILE_HEADERS });
  }
  const body = await upstream.arrayBuffer();
  return new Response(body, {
    status: 200,
    headers: {
      ...TILE_HEADERS,
      "Content-Type": "image/png",
    },
  });
}
