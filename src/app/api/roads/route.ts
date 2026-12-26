import { roadsForView, type SpatialLayerEntry } from "@/lib/spatialCatalog";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function arcgisUrl(entry: SpatialLayerEntry, bbox: string) {
  const [west, south, east, north] = bbox.split(",").map(Number);
  const params = new URLSearchParams({
    where: "1=1",
    geometry: `${west},${south},${east},${north}`,
    geometryType: "esriGeometryEnvelope",
    inSR: "4326",
    spatialRel: "esriSpatialRelIntersects",
    outFields: "*",
    returnGeometry: "true",
    outSR: "4326",
    f: "geojson",
    resultRecordCount: "250",
  });
  return `${entry.url}/${entry.layer}/query?${params.toString()}`;
}

export async function GET(request: Request) {
  const limited = rateLimit(request, "roads", 20, 60_000);
  if (limited) return limited;
  const params = new URL(request.url).searchParams;
  const bbox = params.get("bbox") ?? "";
  const zoom = Number(params.get("zoom"));
  const parts = bbox.split(",").map(Number);
  if (parts.length !== 4 || parts.some((value) => !Number.isFinite(value)) || !Number.isFinite(zoom)) {
    return Response.json({ error: "bbox and zoom are required" }, { status: 400 });
  }
  const view = parts as [number, number, number, number];
  const plan = roadsForView(zoom, view);
  const features: GeoJSON.Feature[] = [];
  const errors: string[] = [];
  for (const entry of plan.active) {
    try {
      const response = await fetch(arcgisUrl(entry, bbox), {
        headers: { "User-Agent": "HistoricalEarthArchive/1.0 (roads)" },
        signal: AbortSignal.timeout(15000),
      });
      const data = await response.json();
      for (const feature of data.features ?? []) {
        features.push({
          ...feature,
          properties: { ...(feature.properties ?? {}), _layer: "scale-roads", _name: String(feature.properties?.[entry.nameField] ?? entry.name), _source: entry.name },
        });
      }
    } catch {
      errors.push(entry.name);
    }
  }
  return Response.json({
    type: "FeatureCollection",
    features,
    active: plan.active.map((entry) => entry.name),
    covering: plan.covering.map((entry) => entry.name),
    tier: plan.tier,
    errors,
  });
}
