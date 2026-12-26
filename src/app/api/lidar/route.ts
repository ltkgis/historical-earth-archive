import { LIDAR_FUNCTIONS, type LidarFunction } from "@/lib/historic-maps";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ALLOWED = new Set<string>(LIDAR_FUNCTIONS.map((item) => item.id));
const USGS = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage";
const MAX_CACHE = 360;
const cache = new Map<string, { body: Buffer; type: string }>();
const inflight = new Map<string, Promise<{ body: Buffer; type: string }>>();

function parseBbox(raw: string | null): string | null {
  if (!raw) return null;
  const parts = raw.split(",").map(Number);
  if (parts.length !== 4 || parts.some((value) => !Number.isFinite(value))) return null;
  const [minx, miny, maxx, maxy] = parts;
  if (!(maxx > minx && maxy > miny)) return null;
  if ([minx, maxx].some((value) => Math.abs(value) > 20037509) || [miny, maxy].some((value) => Math.abs(value) > 20037509)) return null;
  if (maxx - minx > 40075017 || maxy - miny > 40075017) return null;
  return parts.join(",");
}

function remember(key: string, value: { body: Buffer; type: string }) {
  if (cache.size >= MAX_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, value);
}

async function fetchUsgs(fn: LidarFunction, bbox: string): Promise<{ body: Buffer; type: string }> {
  const rule = encodeURIComponent(JSON.stringify({ rasterFunction: fn }));
  const url = `${USGS}?f=image&format=png32&transparent=true&bboxSR=3857&imageSR=3857&size=256,256&bbox=${bbox}&renderingRule=${rule}`;
  let lastError = "USGS 3DEP tile unavailable";
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 40000);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "image/png,image/*;q=0.8" },
        cache: "no-store",
      });
      const type = response.headers.get("content-type") || "image/png";
      const body = Buffer.from(await response.arrayBuffer());
      const png = body.length > 8 && body[0] === 0x89 && body[1] === 0x50 && body[2] === 0x4e && body[3] === 0x47;
      if (response.ok && png) return { body, type: type.includes("image/") ? type : "image/png" };
      lastError = `USGS 3DEP responded ${response.status}`;
      if (response.status < 500 && response.status !== 429 && png) break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : lastError;
    } finally {
      clearTimeout(timer);
    }
    await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
  }
  throw new Error(lastError);
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const fn = params.get("fn") || "";
  const bbox = parseBbox(params.get("bbox"));
  if (!ALLOWED.has(fn) || !bbox) {
    return Response.json({ error: "Invalid LiDAR tile request" }, { status: 400 });
  }
  const key = `${fn}|${bbox}`;
  const cached = cache.get(key);
  if (cached) {
    return new Response(new Uint8Array(cached.body), {
      headers: {
        "content-type": cached.type,
        "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  }
  try {
    let pending = inflight.get(key);
    if (!pending) {
      pending = fetchUsgs(fn as LidarFunction, bbox).finally(() => inflight.delete(key));
      inflight.set(key, pending);
    }
    const tile = await pending;
    remember(key, tile);
    return new Response(new Uint8Array(tile.body), {
      headers: {
        "content-type": tile.type,
        "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return Response.json({ error: "USGS 3DEP tile unavailable" }, { status: 502 });
  }
}
